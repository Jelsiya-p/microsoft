import type { Evaluation, SupervisorFilters, SupportTicket } from "@/types";

export function matchesFilters(ticket: SupportTicket, filters: SupervisorFilters, ignoreStatus = false): boolean {
  return (
    (filters.azureService === "all" || ticket.azureService === filters.azureService) &&
    (filters.intent === "all" || ticket.intent === filters.intent) &&
    (ignoreStatus || filters.status === "all" || ticket.status === filters.status) &&
    (filters.source === "all" || ticket.source === filters.source) &&
    (filters.language === "all" || ticket.language === filters.language) &&
    (filters.region === "all" || ticket.region === filters.region)
  );
}

export function sortByCreated(tickets: SupportTicket[]): SupportTicket[] {
  return [...tickets].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export type QueueMode = "queue" | "reviewed" | "failed";

export function isInQueueMode(ticket: SupportTicket, mode: QueueMode): boolean {
  if (mode === "queue") return ticket.status === "pending_review";
  if (mode === "failed") return ticket.status === "failed";
  return ticket.status !== "pending_review";
}

/**
 * Returns the next ticket in the selected queue mode (pending tickets by default).
 * When `afterTicketId` is given the search continues after that ticket and wraps around.
 */
export function findNextEligibleTicket(
  tickets: SupportTicket[],
  filters: SupervisorFilters,
  options: { afterTicketId?: string; mode?: QueueMode } = {},
): SupportTicket | null {
  const mode = options.mode ?? "queue";
  const ordered = sortByCreated(tickets);
  const eligible = ordered.filter(
    (t) => t.ticketId !== options.afterTicketId && isInQueueMode(t, mode) && matchesFilters(t, filters, true),
  );
  if (!eligible.length) return null;
  if (!options.afterTicketId) return eligible[0];
  const current = ordered.find((t) => t.ticketId === options.afterTicketId);
  if (!current) return eligible[0];
  return eligible.find((t) => t.createdAt > current.createdAt) ?? eligible[0];
}

export function findAdjacentTicket(
  tickets: SupportTicket[],
  ticketId: string,
  direction: "previous" | "next",
): SupportTicket | null {
  const ordered = sortByCreated(tickets);
  const index = ordered.findIndex((t) => t.ticketId === ticketId);
  if (index === -1) return null;
  return ordered[direction === "next" ? index + 1 : index - 1] ?? null;
}

export function evaluationsFor(evaluations: Evaluation[], ticketId: string): Evaluation[] {
  return evaluations
    .filter((e) => e.ticketId === ticketId)
    .sort((a, b) => b.reviewedAt.localeCompare(a.reviewedAt));
}

export function latestEvaluation(evaluations: Evaluation[], ticketId: string): Evaluation | null {
  return evaluationsFor(evaluations, ticketId)[0] ?? null;
}

export interface FailedTicketEntry {
  ticket: SupportTicket;
  evaluation: Evaluation;
  awaitingTrainer: boolean;
}

export function failedTicketEntries(tickets: SupportTicket[], evaluations: Evaluation[]): FailedTicketEntry[] {
  return tickets
    .filter((t) => t.status === "failed" || t.status === "retrained")
    .map((ticket) => {
      const evaluation = evaluationsFor(evaluations, ticket.ticketId).find((e) => e.status === "failed");
      return evaluation
        ? { ticket, evaluation, awaitingTrainer: ticket.status === "failed" && evaluation.badFail }
        : null;
    })
    .filter((e): e is FailedTicketEntry => e !== null)
    .sort((a, b) => b.evaluation.reviewedAt.localeCompare(a.evaluation.reviewedAt));
}

export function supervisorStats(tickets: SupportTicket[], evaluations: Evaluation[], filters: SupervisorFilters) {
  const scoped = tickets.filter((t) => matchesFilters(t, filters, true));
  const failed = failedTicketEntries(scoped, evaluations);
  return {
    waiting: scoped.filter((t) => t.status === "pending_review").length,
    reviewed: scoped.filter((t) => t.status !== "pending_review").length,
    publicTickets: scoped.filter((t) => t.source === "Microsoft Q&A").length,
    total: scoped.length,
    failedAwaitingTrainer: failed.filter((f) => f.awaitingTrainer).length,
  };
}
