import { createId, nextMinorVersion } from "@/lib/utils";
import type { AgentConfiguration } from "@/types";
import type { AppState } from "./mock/app-state";
import { mockRepository } from "./mock/repository";

export function getActiveConfiguration(state: AppState): AgentConfiguration {
  const active = state.configurations.find((c) => c.configurationId === state.activeConfigurationId);
  if (!active) throw new Error("No active configuration");
  return active;
}

function highestVersion(configs: AgentConfiguration[]): string {
  return configs
    .map((c) => c.version)
    .sort((a, b) => {
      const [am, an] = a.split(".").map(Number);
      const [bm, bn] = b.split(".").map(Number);
      return am - bm || an - bn;
    })
    .at(-1) ?? "1.0";
}

// Configuration management for the agent: active version and the trainer's working draft.
export const configurationService = {
  async getActiveConfiguration(): Promise<AgentConfiguration> {
    return getActiveConfiguration(mockRepository.getSnapshot());
  },

  async ensureDraft(): Promise<AgentConfiguration> {
    const existing = mockRepository.getSnapshot().draftConfiguration;
    if (existing) return existing;
    let draft!: AgentConfiguration;
    mockRepository.update((s) => {
      const active = getActiveConfiguration(s);
      draft = {
        ...structuredClone(active),
        configurationId: createId("cfg"),
        version: nextMinorVersion(highestVersion(s.configurations)),
        status: "draft",
        basedOnVersion: active.version,
        changeSummary: "",
        linkedEvaluationIds: [],
        approvedBy: undefined,
        updatedAt: new Date().toISOString(),
      };
      return { ...s, draftConfiguration: draft };
    });
    return draft;
  },

  async updateDraft(mutator: (draft: AgentConfiguration) => AgentConfiguration): Promise<void> {
    mockRepository.update((s) =>
      s.draftConfiguration
        ? { ...s, draftConfiguration: { ...mutator(s.draftConfiguration), updatedAt: new Date().toISOString() } }
        : s,
    );
  },

  // Metadata only: does not touch updatedAt, so existing retest results stay current.
  async linkEvaluation(evaluationId: string): Promise<void> {
    mockRepository.update((s) => {
      const d = s.draftConfiguration;
      if (!d || d.linkedEvaluationIds.includes(evaluationId)) return s;
      return { ...s, draftConfiguration: { ...d, linkedEvaluationIds: [...d.linkedEvaluationIds, evaluationId] } };
    });
  },

  async discardDraft(): Promise<void> {
    mockRepository.update((s) => ({ ...s, draftConfiguration: null }));
  },
};
