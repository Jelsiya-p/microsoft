import { findAdjacentTicket, findNextEligibleTicket, type QueueMode } from "@/lib/ticket-queries";
import type { SupervisorFilters, SupportTicket } from "@/types";
import { mockRepository } from "./mock/repository";

// Ticket retrieval. Mock implementation backed by local state; swap for an API client later.
export const ticketService = {
  async listTickets(): Promise<SupportTicket[]> {
    return mockRepository.read((s) => s.tickets);
  },

  async getTicket(ticketId: string): Promise<SupportTicket | null> {
    return mockRepository.read((s) => s.tickets.find((t) => t.ticketId === ticketId) ?? null);
  },

  async getNextEligibleTicket(options: { afterTicketId?: string; mode?: QueueMode } = {}): Promise<SupportTicket | null> {
    return mockRepository.read((s) => findNextEligibleTicket(s.tickets, s.filters, options));
  },

  async getAdjacentTicket(ticketId: string, direction: "previous" | "next"): Promise<SupportTicket | null> {
    return mockRepository.read((s) => findAdjacentTicket(s.tickets, ticketId, direction));
  },

  async setFilters(filters: SupervisorFilters): Promise<void> {
    mockRepository.update((s) => ({ ...s, filters }));
  },
};
