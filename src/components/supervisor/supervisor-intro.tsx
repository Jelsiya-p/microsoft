"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ArrowRight, Loader2, Sparkles } from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { useWorkflow } from "@/hooks/use-workflow";
import { failedTicketEntries, isInQueueMode, matchesFilters, type QueueMode } from "@/lib/ticket-queries";
import { cn } from "@/lib/utils";
import { DEFAULT_FILTERS } from "@/services/mock/app-state";
import { ticketService } from "@/services";
import { FilterBar } from "./filter-bar";

const MODES: { id: QueueMode; label: string }[] = [
  { id: "queue", label: "To review" },
  { id: "reviewed", label: "Reviewed" },
  { id: "failed", label: "Failed" },
];

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function SupervisorIntro() {
  const router = useRouter();
  const toast = useToast();
  const { state } = useWorkflow();
  const [mode, setMode] = useState<QueueMode>("queue");
  const [loading, setLoading] = useState(false);

  const scoped = useMemo(() => state.tickets.filter((t) => matchesFilters(t, state.filters, true)), [state.tickets, state.filters]);
  const counts = Object.fromEntries(MODES.map((m) => [m.id, scoped.filter((t) => isInQueueMode(t, m.id)).length])) as Record<QueueMode, number>;
  const inMode = scoped.filter((t) => isInQueueMode(t, mode));
  const publicCount = inMode.filter((t) => t.source === "Microsoft Q&A").length;
  const awaitingTrainer = failedTicketEntries(scoped, state.evaluations).filter((f) => f.awaitingTrainer && f.ticket.status === "failed").length;
  const filtered = JSON.stringify(state.filters) !== JSON.stringify(DEFAULT_FILTERS);
  const count = counts[mode];

  const loadNext = async () => {
    setLoading(true);
    try {
      const next = await ticketService.getNextEligibleTicket({ mode });
      if (next) router.push(`/supervisor/ticket/${next.ticketId}`);
      else toast({ tone: "info", title: "No tickets to load", description: "Adjust the filters or switch queue." });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-[calc(100vh-3.5rem)] overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[560px] bg-[radial-gradient(ellipse_55%_60%_at_50%_0%,rgb(0_120_212/0.09),transparent)]" />

      <section className="relative mx-auto max-w-5xl px-6 pt-10">
        <FilterBar filters={state.filters} tickets={state.tickets} onChange={(f) => ticketService.setFilters(f)} />
      </section>

      <section className="relative mx-auto flex max-w-[620px] flex-col items-center px-6 pb-16 pt-24">
        <div className="w-full rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-[0_1px_2px_rgb(0_0_0/0.04),0_12px_40px_-12px_rgb(0_69_120/0.18)]">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-brand-400 to-brand-700 text-white shadow-[0_4px_12px_-4px_rgb(0_120_212/0.6)]">
                <Sparkles className="h-4 w-4" />
              </span>
              <span className="whitespace-nowrap text-[15px] font-semibold text-neutral-800">Azure Support AI</span>
            </div>
            <div role="tablist" aria-label="Ticket queue" className="flex rounded-lg border border-neutral-200 bg-neutral-50 p-0.5">
              {MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  role="tab"
                  aria-selected={mode === m.id}
                  onClick={() => setMode(m.id)}
                  className={cn(
                    "whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-semibold transition-all",
                    mode === m.id ? "bg-white text-brand-700 shadow-[0_1px_3px_rgb(0_0_0/0.1)] ring-1 ring-neutral-200" : "text-neutral-500 hover:text-neutral-800",
                  )}
                >
                  {m.label}
                  <span className={cn("ml-1.5 tabular-nums", mode === m.id ? "text-brand-500" : "text-neutral-400")}>{counts[m.id]}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 pl-12">
            <p className="text-lg font-semibold text-neutral-900">Welcome, Supervisor!</p>
            <p className="mt-1 text-[15px] leading-relaxed text-neutral-600" aria-live="polite">
              {mode === "queue" &&
                (count ? (
                  <>
                    Currently, there {count === 1 ? "is" : "are"} <strong className="font-semibold text-neutral-900">{plural(count, "ticket", "tickets")}</strong> awaiting review
                    {publicCount > 0 && <>, <strong className="font-semibold text-neutral-900">{publicCount}</strong> from public Microsoft Q&A</>}.
                  </>
                ) : (
                  "The review queue is clear."
                ))}
              {mode === "reviewed" &&
                (count ? (
                  <>You have <strong className="font-semibold text-neutral-900">{plural(count, "previously reviewed ticket", "previously reviewed tickets")}</strong> to revisit.</>
                ) : (
                  "No tickets have been reviewed yet."
                ))}
              {mode === "failed" &&
                (count ? (
                  <>
                    There {count === 1 ? "is" : "are"} <strong className="font-semibold text-neutral-900">{plural(count, "failed evaluation", "failed evaluations")}</strong>
                    {awaitingTrainer > 0 && <>, <strong className="font-semibold text-neutral-900">{awaitingTrainer}</strong> awaiting AI Trainer attention</>}.
                  </>
                ) : (
                  "There are no failed evaluations."
                ))}
              {filtered && <span className="text-neutral-400"> Filters applied.</span>}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={loadNext}
          disabled={loading || count === 0}
          className="group mt-10 inline-flex h-12 items-center gap-2 rounded-lg bg-brand-500 px-10 text-sm font-semibold uppercase tracking-[0.1em] text-white shadow-[0_10px_28px_-8px_rgb(0_120_212/0.65)] transition-all hover:-translate-y-px hover:bg-brand-600 hover:shadow-[0_14px_32px_-8px_rgb(0_120_212/0.7)] active:translate-y-0 disabled:cursor-not-allowed disabled:bg-neutral-300 disabled:shadow-none disabled:hover:translate-y-0"
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Load next ticket
          {!loading && <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />}
        </button>
      </section>
    </div>
  );
}
