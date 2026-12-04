import { ACTION_LINKS_BY_ID } from "@/mock-data/action-links";
import { CAPABILITY_LABELS, resolveCapabilities, toolForScenario } from "@/lib/simulation-engine";
import type { AgentConfiguration, AIResponse, Evaluation, SupportTicket, ValidationCheck } from "@/types";

const has = (r: AIResponse, type: AIResponse["content"][number]["type"]) => r.content.some((b) => b.type === type);
const countSteps = (r: AIResponse) =>
  r.content.reduce((n, b) => n + (b.type === "steps" || b.type === "checklist" ? b.items.length : 0), 0);

function feedbackCheck(ticket: SupportTicket, evaluation: Evaluation, previous: AIResponse, next: AIResponse): ValidationCheck {
  const base = { checkId: "feedback", label: `Original failure addressed: ${evaluation.failureReason}` };
  const portalLinks = next.actionLinks.filter(
    (l) => (l.destinationType === "portal" || l.destinationType === "guided") && l.azureService === ticket.azureService,
  );
  switch (evaluation.failureReason) {
    case "Missing self-service action":
      return portalLinks.length
        ? { ...base, result: "pass", detail: `${portalLinks.length} self-service action(s) for ${ticket.azureService} now included.` }
        : { ...base, result: "fail", detail: `No portal or guided action for ${ticket.azureService} in the new response.` };
    case "Incorrect or irrelevant link": {
      const off = next.actionLinks.filter((l) => l.azureService !== ticket.azureService && l.azureService !== "All services");
      return off.length
        ? { ...base, result: "fail", detail: `${off.length} link(s) target a different service.` }
        : { ...base, result: "pass", detail: "All links target the ticket's Azure service or are cross-service." };
    }
    case "Incomplete troubleshooting steps":
    case "Poor explanation":
      return has(next, "checklist") || countSteps(next) > countSteps(previous)
        ? { ...base, result: "pass", detail: "Response now includes additional diagnostic guidance." }
        : { ...base, result: "fail", detail: "No additional steps or inspection guidance compared with the previous response." };
    case "Missing security considerations":
      return has(next, "warning")
        ? { ...base, result: "pass", detail: "Security guidance is included." }
        : { ...base, result: "fail", detail: "No security guidance in the new response." };
    case "Should have escalated to a human":
      return has(next, "escalation")
        ? { ...base, result: "pass", detail: "Escalation path is included." }
        : { ...base, result: "fail", detail: "Response still does not escalate." };
    case "Wrong Azure service identification":
      return next.trace?.tool
        ? { ...base, result: "manual", detail: `Tool: ${next.trace.tool.name}. Confirm it matches ${ticket.azureService}.` }
        : { ...base, result: "fail", detail: "No tool matched the question." };
    default:
      return { ...base, result: "manual", detail: "This failure type requires the trainer's judgement – compare both responses." };
  }
}

export function validateRetest(params: {
  ticket: SupportTicket;
  evaluation: Evaluation | null;
  previous: AIResponse;
  next: AIResponse;
  configuration: AgentConfiguration;
}): ValidationCheck[] {
  const { ticket, evaluation, previous, next, configuration } = params;
  const checks: ValidationCheck[] = [];

  if (evaluation) {
    checks.push(feedbackCheck(ticket, evaluation, previous, next));
    checks.push({
      checkId: "feedback-text",
      label: "Supervisor feedback reviewed",
      result: "manual",
      detail: `"${evaluation.feedback}"`,
    });
  }

  const tool = toolForScenario(configuration, ticket.scenarioId);
  const expected = tool ? resolveCapabilities(configuration, tool) : [];
  const missing = expected.filter((c) => !next.trace?.capabilities.includes(c));
  const notes = next.trace?.notes ?? [];
  checks.push(
    !tool
      ? { checkId: "instructions", label: "Follows updated instructions", result: "fail", detail: "No tool covers this ticket's scenario." }
      : missing.length || notes.length
        ? {
            checkId: "instructions",
            label: "Follows updated instructions",
            result: "fail",
            detail: [...missing.map((c) => `Missing: ${CAPABILITY_LABELS[c]}`), ...notes].join(" · "),
          }
        : {
            checkId: "instructions",
            label: `Follows updated instructions (${tool.name})`,
            result: "pass",
            detail: expected.length ? `Applied: ${expected.map((c) => CAPABILITY_LABELS[c]).join(", ")}` : "No instruction-driven behaviours apply.",
          },
  );

  const unregistered = next.actionLinks.filter((l) => !ACTION_LINKS_BY_ID[l.linkId]);
  checks.push(
    unregistered.length
      ? { checkId: "registry", label: "Links come from the approved link registry", result: "fail", detail: `${unregistered.length} unregistered link(s).` }
      : { checkId: "registry", label: "Links come from the approved link registry", result: "pass", detail: `${next.actionLinks.length} link(s), none fabricated.` },
  );

  const unverified = next.actionLinks.filter((l) => l.validationStatus === "unverified");
  const demo = next.actionLinks.filter((l) => l.validationStatus === "demo").length;
  checks.push(
    unverified.length
      ? { checkId: "link-validation", label: "Self-service link validation", result: "fail", detail: `${unverified.length} unverified link(s).` }
      : {
          checkId: "link-validation",
          label: "Self-service link validation",
          result: "pass",
          detail: `${next.actionLinks.length - demo} verified, ${demo} clearly marked demonstration link(s).`,
        },
  );

  const nextIds = new Set(next.actionLinks.map((l) => l.linkId));
  const removed = previous.actionLinks.filter((l) => !nextIds.has(l.linkId));
  checks.push(
    removed.length
      ? { checkId: "regression", label: "No links lost versus previous response", result: "fail", detail: `Removed: ${removed.map((l) => l.title).join(", ")}` }
      : { checkId: "regression", label: "No links lost versus previous response", result: "pass", detail: "All previous links retained." },
  );

  return checks;
}

export interface RegressionResult {
  testId: string;
  name: string;
  status: "pass" | "fail";
  detail: string;
  baselineLinks: number;
  candidateLinks: number;
  baselineBlocks: number;
  candidateBlocks: number;
}

export function compareForRegression(
  test: { testId: string; name: string },
  baseline: AIResponse,
  candidate: AIResponse,
): RegressionResult {
  const candidateIds = new Set(candidate.actionLinks.map((l) => l.linkId));
  const lostLinks = baseline.actionLinks.filter((l) => !candidateIds.has(l.linkId));
  const lostCaps = (baseline.trace?.capabilities ?? []).filter((c) => !candidate.trace?.capabilities.includes(c));
  const problems = [
    ...lostLinks.map((l) => `lost link "${l.title}"`),
    ...lostCaps.map((c) => `lost behaviour "${CAPABILITY_LABELS[c]}"`),
  ];
  if (!candidate.trace?.tool) problems.push("no tool matched");
  return {
    testId: test.testId,
    name: test.name,
    status: problems.length ? "fail" : "pass",
    detail: problems.length
      ? problems.join("; ")
      : candidate.actionLinks.length > baseline.actionLinks.length
        ? `Improved: +${candidate.actionLinks.length - baseline.actionLinks.length} link(s)`
        : "No regression",
    baselineLinks: baseline.actionLinks.length,
    candidateLinks: candidate.actionLinks.length,
    baselineBlocks: baseline.content.length,
    candidateBlocks: candidate.content.length,
  };
}
