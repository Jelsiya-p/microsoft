import { describe, expect, it } from "vitest";
import { BASELINE_CONFIGURATION, INSTRUCTION_TEMPLATES } from "@/mock-data/configurations";
import { createSeedState, DEFAULT_FILTERS } from "@/services/mock/app-state";
import { simulateResponse } from "./simulation-engine";
import { findNextEligibleTicket } from "./ticket-queries";
import { compareForRegression, validateRetest } from "./validation";
import type { AgentConfiguration, AgentTool, Evaluation } from "@/types";

const seed = createSeedState();
const ticket1024 = seed.tickets.find((t) => t.ticketId === "AZ-QA-1024")!;

const APP_TOOL = "tool-appsvc-http500";

function editTool(config: AgentConfiguration, toolId: string, edit: (t: AgentTool) => AgentTool): AgentConfiguration {
  return { ...config, tools: config.tools.map((t) => (t.toolId === toolId ? edit(t) : t)) };
}

const withPortalInstruction = (config: AgentConfiguration) =>
  editTool(config, APP_TOOL, (t) => ({ ...t, instructions: [...t.instructions, { instructionId: "new", text: INSTRUCTION_TEMPLATES.portal }] }));

const run = (config: AgentConfiguration, input = ticket1024.question, scenarioId: string | null = ticket1024.scenarioId) =>
  simulateResponse({ input, configuration: config, ticketId: "t", scenarioId: scenarioId ?? undefined, responseId: "r", generatedAt: "2026-12-04T00:00:00Z" });

describe("simulation engine", () => {
  it("reproduces the AZ-QA-1024 failure: no App Service portal action under v1.0", () => {
    const links = ticket1024.aiResponse.actionLinks;
    expect(links.some((l) => l.destinationType === "portal")).toBe(false);
    expect(links.some((l) => l.destinationType === "learn")).toBe(true);
  });

  it("adds portal action cards and inspection guidance once the trainer adds the portal instruction", () => {
    const response = run(withPortalInstruction(BASELINE_CONFIGURATION));
    expect(response.actionLinks.map((l) => l.linkId)).toContain("lnk-appsvc-diagnose");
    expect(response.content.some((b) => b.type === "checklist")).toBe(true);
  });

  it("reports missing self-service actions instead of inventing a link", () => {
    const config = editTool(withPortalInstruction(BASELINE_CONFIGURATION), APP_TOOL, (t) => ({ ...t, actionLinkIds: [] }));
    const response = run(config);
    expect(response.actionLinks.some((l) => l.destinationType === "portal")).toBe(false);
    expect(response.trace?.notes.join(" ")).toMatch(/no self-service actions selected/);
  });

  it("escalates when the matching tool is inactive", () => {
    const config = editTool(BASELINE_CONFIGURATION, APP_TOOL, (t) => ({ ...t, status: "inactive" }));
    const response = run(config);
    expect(response.content).toEqual([expect.objectContaining({ type: "escalation" })]);
  });

  it("matches free text to a tool through its example questions", () => {
    const response = run(BASELINE_CONFIGURATION, "Which NSG rule is blocking port 3389?", null);
    expect(response.trace?.tool?.name).toBe("vm_remote_access");
  });

  it("falls back to escalation for questions outside the scenario library", () => {
    const response = run(BASELINE_CONFIGURATION, "How do I change my billing currency?", null);
    expect(response.trace?.tool).toBeNull();
    expect(response.content.some((b) => b.type === "escalation")).toBe(true);
  });
});

describe("review queue", () => {
  it("returns the oldest pending ticket matching filters and skips reviewed tickets", () => {
    const next = findNextEligibleTicket(seed.tickets, { ...DEFAULT_FILTERS, azureService: "Azure Storage" });
    expect(next?.ticketId).toBe("AZ-QA-1038");
    const reviewedTickets = seed.tickets.map((t) => (t.ticketId === "AZ-QA-1038" ? { ...t, status: "passed" as const } : t));
    expect(findNextEligibleTicket(reviewedTickets, { ...DEFAULT_FILTERS, azureService: "Azure Storage" })).toBeNull();
    expect(
      findNextEligibleTicket(reviewedTickets, { ...DEFAULT_FILTERS, azureService: "Azure Storage" }, { mode: "reviewed" })?.ticketId,
    ).toBe("AZ-QA-1012");
  });

  it("loads only failed tickets in failed mode", () => {
    expect(findNextEligibleTicket(seed.tickets, DEFAULT_FILTERS, { mode: "failed" })?.ticketId).toBe("AZ-QA-1009");
  });

  it("continues after the current ticket and wraps around", () => {
    expect(findNextEligibleTicket(seed.tickets, DEFAULT_FILTERS, { afterTicketId: "AZ-QA-1024" })?.ticketId).toBe("AZ-QA-1031");
    expect(findNextEligibleTicket(seed.tickets, DEFAULT_FILTERS, { afterTicketId: "AZ-QA-1083" })?.ticketId).toBe("AZ-QA-1024");
  });
});

describe("retest validation", () => {
  const evaluation: Evaluation = {
    evaluationId: "e1",
    ticketId: "AZ-QA-1024",
    responseId: ticket1024.aiResponse.responseId,
    status: "failed",
    failureReason: "Missing self-service action",
    feedback: "Response lacks a direct diagnostic action.",
    badFail: true,
    reviewedAt: "2026-12-04T00:00:00Z",
    reviewer: "Test",
    configurationVersion: "1.0",
  };

  it("fails before and passes after the fix for a missing self-service action", () => {
    const before = validateRetest({ ticket: ticket1024, evaluation, previous: ticket1024.aiResponse, next: ticket1024.aiResponse, configuration: BASELINE_CONFIGURATION });
    expect(before.find((c) => c.checkId === "feedback")?.result).toBe("fail");

    const improvedConfig = withPortalInstruction(BASELINE_CONFIGURATION);
    const after = validateRetest({ ticket: ticket1024, evaluation, previous: ticket1024.aiResponse, next: run(improvedConfig), configuration: improvedConfig });
    expect(after.filter((c) => c.result === "fail")).toEqual([]);
  });

  it("flags regressions when a change removes links from another scenario", () => {
    const input = "Listing blobs in my storage account fails with 403 AuthorizationPermissionMismatch.";
    const baseline = run(BASELINE_CONFIGURATION, input, null);
    const broken = editTool(BASELINE_CONFIGURATION, "tool-storage-403", (t) => ({ ...t, instructions: t.instructions.filter((i) => !/documentation/i.test(i.text)) }));
    const result = compareForRegression({ testId: "x", name: "Storage" }, baseline, run(broken, input, null));
    expect(result.status).toBe("fail");
    expect(result.detail).toMatch(/lost link/);
  });
});
