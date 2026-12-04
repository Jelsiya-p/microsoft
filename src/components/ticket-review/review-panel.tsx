"use client";

import Link from "next/link";
import { useCallback, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Home, Loader2, MoreVertical } from "lucide-react";
import { useClickOutside } from "@/hooks/use-click-outside";
import { cn, formatDateTime } from "@/lib/utils";
import type { Evaluation, SupportTicket } from "@/types";

function Chip({ label, value, tone = "neutral" }: { label: string; value: string; tone?: "brand" | "neutral" }) {
  return (
    <span
      className={cn(
        "inline-flex max-w-full items-center gap-1 truncate rounded-md px-2 py-1 text-xs ring-1 ring-inset",
        tone === "brand" ? "bg-brand-50 text-brand-800 ring-brand-200" : "bg-white text-neutral-800 ring-neutral-200",
      )}
    >
      <span className={tone === "brand" ? "text-brand-600" : "text-neutral-500"}>{label}:</span>
      <span className="truncate font-medium">{value}</span>
    </span>
  );
}

export function TicketParameters({ ticket }: { ticket: SupportTicket }) {
  return (
    <section>
      <h2 className="text-[13px] font-semibold text-neutral-900">Ticket parameters</h2>
      <div className="mt-3 flex flex-wrap gap-1.5">
        <Chip label="Intent" value={ticket.intent} tone="brand" />
        <Chip label="Service" value={ticket.azureService} />
        <Chip label="Category" value={ticket.category} />
        <Chip label="Source" value={ticket.source} />
        <Chip label="Language" value={ticket.language} />
        <Chip label="Region" value={ticket.region} />
        <Chip label="Agent" value={`v${ticket.aiResponse.trace?.configurationVersion ?? "1.0"}`} />
      </div>
    </section>
  );
}

export function ReviewResponsePanel({
  latest,
  busy,
  hasPrevious,
  hasNext,
  onPass,
  onFail,
  onPrevious,
  onNext,
}: {
  latest: Evaluation | null;
  busy: boolean;
  hasPrevious: boolean;
  hasNext: boolean;
  onPass: () => void;
  onFail: () => void;
  onPrevious: () => void;
  onNext: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useClickOutside(ref, menuOpen, useCallback(() => setMenuOpen(false), []));
  const item = "flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-neutral-700 hover:bg-neutral-50 disabled:cursor-not-allowed disabled:text-neutral-300 disabled:hover:bg-white";

  return (
    <section className="rounded-xl border border-neutral-200/80 bg-white p-5 shadow-[0_1px_2px_rgb(0_0_0/0.04),0_12px_32px_-14px_rgb(0_69_120/0.2)]">
      <div className="flex items-center justify-between">
        <h2 className="text-[15px] font-semibold text-neutral-900">Review response</h2>
        <div ref={ref} className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="More actions"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            className="rounded-md p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
          >
            <MoreVertical className="h-4 w-4" />
          </button>
          {menuOpen && (
            <div role="menu" className="absolute right-0 z-20 mt-1 w-52 overflow-hidden rounded-lg border border-neutral-200 bg-white py-1 shadow-xl">
              <button type="button" role="menuitem" className={item} disabled={!hasPrevious} onClick={() => { setMenuOpen(false); onPrevious(); }}>
                <ChevronLeft className="h-4 w-4" /> Previous ticket
              </button>
              <button type="button" role="menuitem" className={item} disabled={!hasNext} onClick={() => { setMenuOpen(false); onNext(); }}>
                <ChevronRight className="h-4 w-4" /> Next ticket
              </button>
              <Link href="/supervisor" role="menuitem" className={cn(item, "border-t border-neutral-100")}>
                <Home className="h-4 w-4" /> Supervisor homepage
              </Link>
            </div>
          )}
        </div>
      </div>
      <div className="mt-4 space-y-2.5">
        <button
          type="button"
          disabled={busy}
          onClick={onPass}
          className="flex h-10 w-full items-center justify-center gap-2 rounded-md bg-brand-500 text-sm font-semibold text-white shadow-[0_6px_16px_-6px_rgb(0_120_212/0.6)] transition-colors hover:bg-brand-600 disabled:opacity-60"
        >
          {busy && <Loader2 className="h-4 w-4 animate-spin" />} Pass
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onFail}
          className="flex h-10 w-full items-center justify-center rounded-md border border-neutral-300 bg-white text-sm font-semibold text-neutral-800 transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700 disabled:opacity-60"
        >
          Fail
        </button>
      </div>
      {latest && (
        <p className="mt-4 border-t border-neutral-100 pt-3 text-xs text-neutral-500">
          Last decision:{" "}
          <span className={latest.status === "passed" ? "font-semibold text-emerald-700" : "font-semibold text-red-700"}>
            {latest.status === "passed" ? "Passed" : "Failed"}
          </span>{" "}
          · {latest.reviewer} · {formatDateTime(latest.reviewedAt)}
        </p>
      )}
    </section>
  );
}
