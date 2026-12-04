import { createId } from "@/lib/utils";
import type { AgentConfiguration } from "@/types";
import type { AppState } from "./mock/app-state";
import { mockRepository } from "./mock/repository";

function upsert(configs: AgentConfiguration[], config: AgentConfiguration): AgentConfiguration[] {
  return configs.some((c) => c.configurationId === config.configurationId)
    ? configs.map((c) => (c.configurationId === config.configurationId ? config : c))
    : [...configs, config];
}

function requireDraft(state: AppState): AgentConfiguration {
  if (!state.draftConfiguration) throw new Error("There is no draft configuration to publish.");
  return state.draftConfiguration;
}

// Publishing workflow for the mock environment. Approval records a new configuration
// version; it does not update any production AI agent.
export const publishingService = {
  async approveDraft(params: { changeSummary: string; approver: string }): Promise<AgentConfiguration> {
    let approved!: AgentConfiguration;
    mockRepository.update((s) => {
      const draft = requireDraft(s);
      const now = new Date().toISOString();
      approved = { ...draft, status: "approved", changeSummary: params.changeSummary, approvedBy: params.approver, updatedAt: now };
      const linkedTickets = new Set(
        s.evaluations.filter((e) => approved.linkedEvaluationIds.includes(e.evaluationId)).map((e) => e.ticketId),
      );
      const configurations = upsert(
        s.configurations.map((c) => (c.configurationId === s.activeConfigurationId ? { ...c, status: "superseded" as const } : c)),
        approved,
      );
      return {
        ...s,
        configurations,
        activeConfigurationId: approved.configurationId,
        draftConfiguration: null,
        tickets: s.tickets.map((t) => (linkedTickets.has(t.ticketId) ? { ...t, status: "retrained" as const, updatedAt: now } : t)),
        activity: [
          {
            activityId: createId("act"),
            at: now,
            actor: params.approver,
            kind: "configuration" as const,
            message: `Approved configuration v${approved.version} in the mock environment (${linkedTickets.size} linked ticket(s)).`,
          },
          ...s.activity,
        ],
      };
    });
    return approved;
  },

  async saveDraft(params: { changeSummary: string; author: string }): Promise<AgentConfiguration> {
    let saved!: AgentConfiguration;
    mockRepository.update((s) => {
      const draft = requireDraft(s);
      const now = new Date().toISOString();
      saved = { ...draft, status: "draft", changeSummary: params.changeSummary, updatedAt: now };
      return {
        ...s,
        draftConfiguration: saved,
        configurations: upsert(s.configurations, saved),
        activity: [
          { activityId: createId("act"), at: now, actor: params.author, kind: "configuration" as const, message: `Saved configuration v${saved.version} as draft.` },
          ...s.activity,
        ],
      };
    });
    return saved;
  },

  async rejectDraft(params: { reason: string; reviewer: string }): Promise<AgentConfiguration> {
    let rejected!: AgentConfiguration;
    mockRepository.update((s) => {
      const draft = requireDraft(s);
      const now = new Date().toISOString();
      rejected = { ...draft, status: "rejected", changeSummary: params.reason || draft.changeSummary, updatedAt: now };
      return {
        ...s,
        draftConfiguration: null,
        configurations: upsert(s.configurations, rejected),
        activity: [
          { activityId: createId("act"), at: now, actor: params.reviewer, kind: "configuration" as const, message: `Rejected configuration v${rejected.version}.` },
          ...s.activity,
        ],
      };
    });
    return rejected;
  },
};
