import { failedTicketEntries, type FailedTicketEntry } from "@/lib/ticket-queries";
import { mockRepository } from "./mock/repository";

// Failed ticket retrieval for the AI Trainer.
export const failedTicketService = {
  async listFailedTickets(): Promise<FailedTicketEntry[]> {
    return mockRepository.read((s) => failedTicketEntries(s.tickets, s.evaluations));
  },

  async getFailedTicket(ticketId: string): Promise<FailedTicketEntry | null> {
    return mockRepository.read((s) => failedTicketEntries(s.tickets, s.evaluations).find((e) => e.ticket.ticketId === ticketId) ?? null);
  },
};
