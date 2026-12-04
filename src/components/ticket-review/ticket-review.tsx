"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ChevronLeft } from "lucide-react";
import { FailureFeedbackModal, type FailureFeedback } from "@/components/feedback/failure-feedback-modal";
import { useToast } from "@/components/ui/toast";
import { useWorkflow } from "@/hooks/use-workflow";
import { appConfig } from "@/lib/config";
import { evaluationsFor, findAdjacentTicket, matchesFilters } from "@/lib/ticket-queries";
import { evaluationService, ticketService } from "@/services";
import { AgentMessageCard, CustomerMessageCard } from "./message-cards";
import { ReviewResponsePanel, TicketParameters } from "./review-panel";

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function ReviewBar({ reviewedToday, left }: { reviewedToday: number; left: number }) {
  return (
    <div className="sticky top-14 z-30 border-b border-neutral-200 bg-white/90 backdrop-blur">
      <div className="mx-auto grid h-11 max-w-6xl grid-cols-[1fr_auto_1fr] items-center px-6 text-[13px]">
        <Link href="/supervisor" className="flex items-center gap-1 justify-self-start font-medium text-neutral-600 hover:text-brand-700">
          <ChevronLeft className="h-4 w-4" /> Supervisor homepage
        </Link>
        <p className="text-neutral-600" aria-live="polite">
          {reviewedToday === 0 ? (
            "You haven't reviewed any tickets today yet."
          ) : (
            <>You&apos;ve reviewed <strong className="font-semibold text-neutral-900">{plural(reviewedToday, "ticket", "tickets")}</strong> today.</>
          )}{" "}
          <strong className="font-semibold text-neutral-900">{plural(left, "ticket", "tickets")}</strong> left in this queue.
        </p>
        <span />
      </div>
    </div>
  );
}

export function TicketReview({ ticketId }: { ticketId: string }) {
  const router = useRouter();
  const toast = useToast();
  const { state, getTicket } = useWorkflow();
  const [failOpen, setFailOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const ticket = getTicket(ticketId);
  const today = new Date().toDateString();
  const reviewedToday = state.evaluations.filter((e) => e.reviewer === appConfig.reviewerName && new Date(e.reviewedAt).toDateString() === today).length;
  const left = state.tickets.filter((t) => t.status === "pending_review" && matchesFilters(t, state.filters, true)).length;

  if (!ticket) {
    return (
      <>
        <ReviewBar reviewedToday={reviewedToday} left={left} />
        <div className="mx-auto max-w-6xl px-6 py-16 text-center text-sm text-neutral-600">
          Ticket <span className="font-mono">{ticketId}</span> was not found.
        </div>
      </>
    );
  }

  const latest = evaluationsFor(state.evaluations, ticket.ticketId)[0] ?? null;
  const previous = findAdjacentTicket(state.tickets, ticket.ticketId, "previous");
  const next = findAdjacentTicket(state.tickets, ticket.ticketId, "next");

  const goToNextEligible = async () => {
    const nextTicket = await ticketService.getNextEligibleTicket({ afterTicketId: ticket.ticketId });
    if (nextTicket) router.push(`/supervisor/ticket/${nextTicket.ticketId}`);
    else {
      toast({ tone: "info", title: "Review queue complete", description: "There are no more tickets awaiting review for the selected filters." });
      router.push("/supervisor");
    }
  };

  const pass = async () => {
    setBusy(true);
    try {
      await evaluationService.submitEvaluation({ ticketId: ticket.ticketId, status: "passed", reviewer: appConfig.reviewerName });
      toast({ tone: "success", title: `${ticket.ticketId} passed`, description: "Loading the next ticket." });
      await goToNextEligible();
    } finally {
      setBusy(false);
    }
  };

  const confirmFailure = (f: FailureFeedback) =>
    evaluationService.submitEvaluation({ ticketId: ticket.ticketId, status: "failed", reviewer: appConfig.reviewerName, ...f });

  return (
    <>
      <ReviewBar reviewedToday={reviewedToday} left={left} />
      <div className="mx-auto max-w-6xl px-6 pb-16 pt-8">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_272px]">
          <div className="min-w-0">
            <h1 className="text-xl font-semibold tracking-tight text-neutral-900">{ticket.title}</h1>
            <p className="mt-1 text-[13px] text-neutral-500">
              Ticket ID: <span className="font-mono text-neutral-700">{ticket.ticketId}</span>
            </p>
            <div className="mt-6 space-y-4">
              <CustomerMessageCard ticket={ticket} />
              <AgentMessageCard response={ticket.aiResponse} />
            </div>
          </div>

          <aside className="space-y-6 lg:sticky lg:top-[7.5rem] lg:self-start lg:pt-[4.25rem]">
            <TicketParameters ticket={ticket} />
            <div className="h-px bg-neutral-200" />
            <ReviewResponsePanel
              latest={latest}
              busy={busy}
              hasPrevious={Boolean(previous)}
              hasNext={Boolean(next)}
              onPass={pass}
              onFail={() => setFailOpen(true)}
              onPrevious={() => previous && router.push(`/supervisor/ticket/${previous.ticketId}`)}
              onNext={() => next && router.push(`/supervisor/ticket/${next.ticketId}`)}
            />
          </aside>
        </div>
      </div>

      <FailureFeedbackModal
        key={ticket.ticketId}
        open={failOpen}
        ticketId={ticket.ticketId}
        onCancel={() => setFailOpen(false)}
        onConfirm={confirmFailure}
        onNextTicket={goToNextEligible}
      />
    </>
  );
}
