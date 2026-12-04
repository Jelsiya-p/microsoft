import { createId } from "@/lib/utils";
import type { Evaluation, FailureReason } from "@/types";
import { mockRepository } from "./mock/repository";

export interface EvaluationSubmission {
  ticketId: string;
  status: "passed" | "failed";
  failureReason?: FailureReason | null;
  feedback?: string;
  badFail?: boolean;
  reviewer: string;
}

// Evaluation submission. Records the supervisor's decision against the ticket's current AI response.
export const evaluationService = {
  async submitEvaluation(input: EvaluationSubmission): Promise<Evaluation> {
    const state = mockRepository.getSnapshot();
    const ticket = state.tickets.find((t) => t.ticketId === input.ticketId);
    if (!ticket) throw new Error(`Ticket ${input.ticketId} not found`);
    if (input.status === "failed" && (!input.failureReason || !input.feedback?.trim())) {
      throw new Error("A failure reason and feedback are required for a failed evaluation.");
    }
    const active = state.configurations.find((c) => c.configurationId === state.activeConfigurationId);
    const now = new Date().toISOString();
    const evaluation: Evaluation = {
      evaluationId: createId("eval"),
      ticketId: ticket.ticketId,
      responseId: ticket.aiResponse.responseId,
      status: input.status,
      failureReason: input.status === "failed" ? (input.failureReason ?? null) : null,
      feedback: input.feedback?.trim() ?? "",
      badFail: input.status === "failed" ? Boolean(input.badFail) : false,
      reviewedAt: now,
      reviewer: input.reviewer,
      configurationVersion: active?.version ?? "unknown",
    };
    mockRepository.update((s) => ({
      ...s,
      evaluations: [...s.evaluations, evaluation],
      tickets: s.tickets.map((t) => (t.ticketId === ticket.ticketId ? { ...t, status: input.status, updatedAt: now } : t)),
      activity: [
        {
          activityId: createId("act"),
          at: now,
          actor: input.reviewer,
          kind: "evaluation",
          ticketId: ticket.ticketId,
          message:
            input.status === "passed"
              ? `Passed AI response for ${ticket.ticketId}.`
              : `Failed AI response for ${ticket.ticketId}: ${evaluation.failureReason}${evaluation.badFail ? " (bad fail – sent to Trainer)" : " (excluded from training)"}.`,
        },
        ...s.activity,
      ],
    }));
    return evaluation;
  },
};
