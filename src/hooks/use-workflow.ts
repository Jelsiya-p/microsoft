"use client";

import { useMemo } from "react";
import { getActiveConfiguration } from "@/services";
import { failedTicketEntries, latestEvaluation, supervisorStats } from "@/lib/ticket-queries";
import { useAppState } from "./use-app-state";

// Derived, read-only views of the workflow state used across screens.
export function useWorkflow() {
  const state = useAppState();
  return useMemo(() => {
    const activeConfiguration = getActiveConfiguration(state);
    return {
      state,
      activeConfiguration,
      draft: state.draftConfiguration,
      stats: supervisorStats(state.tickets, state.evaluations, state.filters),
      failedEntries: failedTicketEntries(state.tickets, state.evaluations),
      getTicket: (id: string) => state.tickets.find((t) => t.ticketId === id) ?? null,
      latestEvaluation: (id: string) => latestEvaluation(state.evaluations, id),
    };
  }, [state]);
}
