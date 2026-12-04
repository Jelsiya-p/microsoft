"use client";

import { useState, type ReactNode } from "react";
import { ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";

export function SectionCard({ title, count, children, footer, defaultOpen = true }: { title: string; count?: number; children: ReactNode; footer?: ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="rounded-lg border border-neutral-200 bg-neutral-50/70">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center gap-2 px-4 py-3 text-left">
        <span className="flex-1 text-[13px] font-semibold text-neutral-800">{title}</span>
        {count !== undefined && <span className="rounded-md bg-white px-1.5 py-0.5 text-[11px] font-semibold text-neutral-500 ring-1 ring-neutral-200">{count}</span>}
        <ChevronUp className={cn("h-4 w-4 text-neutral-400 transition-transform", !open && "rotate-180")} />
      </button>
      {open && (
        <div className="space-y-2 px-3 pb-3">
          {children}
          {footer}
        </div>
      )}
    </section>
  );
}
