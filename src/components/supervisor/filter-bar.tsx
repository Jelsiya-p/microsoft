"use client";

import { ChevronDown } from "lucide-react";
import { AZURE_SERVICES } from "@/mock-data/configurations";
import { DEFAULT_FILTERS } from "@/services/mock/app-state";
import { cn } from "@/lib/utils";
import type { SupervisorFilters, SupportTicket } from "@/types";

type FilterKey = Exclude<keyof SupervisorFilters, "status">;

const unique = <T,>(values: T[]) => Array.from(new Set(values)).sort();

export function FilterBar({ filters, tickets, onChange }: { filters: SupervisorFilters; tickets: SupportTicket[]; onChange: (f: SupervisorFilters) => void }) {
  const active = JSON.stringify(filters) !== JSON.stringify(DEFAULT_FILTERS);
  const fields: { key: FilterKey; label: string; all: string; options: string[]; wide?: boolean }[] = [
    { key: "azureService", label: "Azure service", all: "All services", options: AZURE_SERVICES, wide: true },
    { key: "intent", label: "Intent", all: "All intents", options: unique(tickets.map((t) => t.intent)), wide: true },
    { key: "source", label: "Source", all: "All sources", options: unique(tickets.map((t) => t.source)) },
    { key: "language", label: "Language", all: "All languages", options: unique(tickets.map((t) => t.language)) },
    { key: "region", label: "Region", all: "All regions", options: unique(tickets.map((t) => t.region)) },
  ];
  return (
    <div className="grid grid-cols-2 items-end gap-x-4 gap-y-3 md:grid-cols-[1.3fr_1.3fr_1fr_1fr_1fr_auto]">
      {fields.map((f) => {
        const selected = filters[f.key] !== "all";
        return (
          <label key={f.key} className="block min-w-0">
            <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.08em] text-neutral-500">{f.label}</span>
            <span className="relative block">
              <select
                value={filters[f.key]}
                onChange={(e) => onChange({ ...filters, [f.key]: e.target.value })}
                className={cn(
                  "h-10 w-full appearance-none truncate rounded-md border bg-white pl-3 pr-9 text-sm shadow-[0_1px_2px_rgb(0_0_0/0.04)] transition-colors focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20",
                  selected ? "border-brand-300 font-medium text-brand-800" : "border-neutral-300 text-neutral-700 hover:border-neutral-400",
                )}
              >
                <option value="all">{f.all}</option>
                {f.options.map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            </span>
          </label>
        );
      })}
      <button
        type="button"
        disabled={!active}
        onClick={() => onChange(DEFAULT_FILTERS)}
        className="h-10 rounded-md border border-neutral-300 bg-white px-5 text-xs font-semibold uppercase tracking-[0.08em] text-neutral-700 shadow-[0_1px_2px_rgb(0_0_0/0.04)] transition-colors hover:bg-neutral-50 disabled:cursor-not-allowed disabled:text-neutral-400 disabled:hover:bg-white"
      >
        Clear
      </button>
    </div>
  );
}
