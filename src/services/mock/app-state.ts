import { simulateResponse } from "@/lib/simulation-engine";
import { BASELINE_CONFIGURATION } from "@/mock-data/configurations";
import { SEED_EVALUATIONS, TICKET_SEEDS } from "@/mock-data/tickets";
import type {
  ActivityEntry,
  AgentConfiguration,
  Evaluation,
  SimulationRun,
  SupervisorFilters,
  SupportTicket,
} from "@/types";

export interface AppState {
  schemaVersion: typeof SCHEMA_VERSION;
  tickets: SupportTicket[];
  evaluations: Evaluation[];
  configurations: AgentConfiguration[];
  activeConfigurationId: string;
  draftConfiguration: AgentConfiguration | null;
  simulationRuns: SimulationRun[];
  filters: SupervisorFilters;
  activity: ActivityEntry[];
}

// Bump when the persisted state shape changes so stale browser data is discarded.
export const SCHEMA_VERSION = 2 as const;

export const DEFAULT_FILTERS: SupervisorFilters = {
  azureService: "all",
  intent: "all",
  status: "all",
  source: "all",
  language: "all",
  region: "all",
};

const addMinutes = (iso: string, minutes: number) => new Date(new Date(iso).getTime() + minutes * 60_000).toISOString();

export function createSeedState(): AppState {
  const config = BASELINE_CONFIGURATION;
  const tickets: SupportTicket[] = TICKET_SEEDS.map((seed) => {
    const generatedAt = addMinutes(seed.createdAt, 4);
    // Historical responses were produced by agent configuration v1.0.
    const aiResponse = simulateResponse({
      input: seed.question,
      configuration: config,
      ticketId: seed.ticketId,
      scenarioId: seed.scenarioId,
      references: seed.knowledgeReferences,
      responseId: `resp-${seed.ticketId}-v${config.version}`,
      generatedAt,
    });
    return { ...seed, aiResponse, updatedAt: generatedAt };
  });

  const evaluations: Evaluation[] = SEED_EVALUATIONS.map((e) => ({
    ...e,
    responseId: `resp-${e.ticketId}-v${config.version}`,
    configurationVersion: config.version,
  }));

  return {
    schemaVersion: SCHEMA_VERSION,
    tickets,
    evaluations,
    configurations: [config],
    activeConfigurationId: config.configurationId,
    draftConfiguration: null,
    simulationRuns: [],
    filters: DEFAULT_FILTERS,
    activity: [
      {
        activityId: "act-seed-config",
        at: config.updatedAt,
        actor: "AI Operations",
        kind: "configuration",
        message: "Published agent configuration v1.0 to the mock environment.",
      },
      ...evaluations.map((e) => ({
        activityId: `act-${e.evaluationId}`,
        at: e.reviewedAt,
        actor: e.reviewer,
        kind: "evaluation" as const,
        ticketId: e.ticketId,
        message: `${e.status === "passed" ? "Passed" : "Failed"} AI response for ${e.ticketId}.`,
      })),
    ],
  };
}
