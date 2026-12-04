import { simulateResponse } from "@/lib/simulation-engine";
import { createId, delay } from "@/lib/utils";
import type { AgentConfiguration, AIResponse, KnowledgeReference, SimulationRun } from "@/types";
import { getActiveConfiguration } from "./configuration-service";
import { mockRepository } from "./mock/repository";

export interface GenerateRequest {
  input: string;
  configuration: AgentConfiguration;
  ticketId?: string | null;
  scenarioId?: string;
  references?: KnowledgeReference[];
}

// Contract for whatever produces AI responses. The prototype uses a deterministic
// local simulator; a future agent API client can implement the same interface.
export interface ResponseGenerator {
  readonly kind: "deterministic-simulation" | "agent-api";
  generate(request: GenerateRequest): Promise<AIResponse>;
}

export const deterministicGenerator: ResponseGenerator = {
  kind: "deterministic-simulation",
  async generate(request) {
    await delay(850);
    return simulateResponse({
      ...request,
      responseId: createId("resp"),
      generatedAt: new Date().toISOString(),
    });
  },
};

const MAX_RUNS = 40;

// Response simulation. Runs a question through the draft (or active) configuration.
export const simulationService = {
  generator: deterministicGenerator as ResponseGenerator,

  async run(params: { input: string; ticketId?: string | null; target: "draft" | "active"; record?: boolean }): Promise<SimulationRun> {
    const state = mockRepository.getSnapshot();
    const configuration =
      params.target === "draft" && state.draftConfiguration ? state.draftConfiguration : getActiveConfiguration(state);
    const ticket = params.ticketId ? state.tickets.find((t) => t.ticketId === params.ticketId) : undefined;
    const response = await this.generator.generate({
      input: params.input,
      configuration,
      ticketId: ticket?.ticketId ?? null,
      // Use the ticket's known scenario only when the trainer is replaying the original question.
      scenarioId: ticket && params.input.trim() === ticket.question.trim() ? ticket.scenarioId : undefined,
      references: ticket?.knowledgeReferences,
    });
    const run: SimulationRun = {
      runId: createId("run"),
      ticketId: ticket?.ticketId ?? null,
      input: params.input,
      configurationId: configuration.configurationId,
      configurationVersion: configuration.version,
      response,
      ranAt: new Date().toISOString(),
    };
    if (params.record !== false) {
      mockRepository.update((s) => ({ ...s, simulationRuns: [run, ...s.simulationRuns].slice(0, MAX_RUNS) }));
    }
    return run;
  },
};
