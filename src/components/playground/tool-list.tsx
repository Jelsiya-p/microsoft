"use client";

import { useState } from "react";
import { ChevronDown, Plus, Search, SlidersHorizontal } from "lucide-react";
import { AZURE_SERVICES } from "@/mock-data/configurations";
import { cn } from "@/lib/utils";
import type { AgentTool, ToolStatus } from "@/types";

export const GENERAL_ID = "general";

const STATUS_DOT: Record<ToolStatus, string> = {
  active: "bg-emerald-500",
  draft: "bg-amber-400",
  inactive: "bg-neutral-300",
};

export function ToolList({
  tools,
  selectedId,
  editedIds,
  generalEdited,
  ticketToolId,
  onSelect,
  onAdd,
}: {
  tools: AgentTool[];
  selectedId: string;
  editedIds: Set<string>;
  generalEdited: boolean;
  ticketToolId?: string;
  onSelect: (id: string) => void;
  onAdd: () => void;
}) {
  const [query, setQuery] = useState("");
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const q = query.trim().toLowerCase();
  const visible = tools.filter((t) => !q || `${t.name} ${t.description} ${t.azureService}`.toLowerCase().includes(q));
  const groups = AZURE_SERVICES.map((service) => ({ service, tools: visible.filter((t) => t.azureService === service) })).filter((g) => g.tools.length);

  const toggle = (service: string) =>
    setCollapsed((c) => {
      const next = new Set(c);
      if (next.has(service)) next.delete(service);
      else next.add(service);
      return next;
    });

  const item = (active: boolean) =>
    cn("flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-[13px] transition-colors", active ? "bg-brand-50 font-semibold text-brand-800" : "text-neutral-700 hover:bg-neutral-100");

  return (
    <div className="flex min-h-0 flex-col border-r border-neutral-200">
      <div className="p-3">
        <label className="relative block">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search"
            aria-label="Search tools"
            className="h-9 w-full rounded-md border border-neutral-300 bg-white pl-8 pr-3 text-sm placeholder:text-neutral-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
          />
        </label>
      </div>
      <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3 pb-3" aria-label="Tools">
        {!q && (
          <button type="button" onClick={() => onSelect(GENERAL_ID)} className={item(selectedId === GENERAL_ID)}>
            <SlidersHorizontal className="h-3.5 w-3.5 shrink-0 text-neutral-400" />
            <span className="flex-1 truncate">agent_instructions</span>
            {generalEdited && <span className="h-1.5 w-1.5 rounded-full bg-brand-500" title="Edited in this revision" />}
          </button>
        )}
        {groups.map((g) => {
          const isCollapsed = collapsed.has(g.service) && !q;
          return (
            <div key={g.service} className="pt-1">
              <button type="button" onClick={() => toggle(g.service)} aria-expanded={!isCollapsed} className="flex w-full items-center gap-1.5 px-1 py-2 text-left">
                <ChevronDown className={cn("h-3.5 w-3.5 text-neutral-400 transition-transform", isCollapsed && "-rotate-90")} />
                <span className="flex-1 text-[13px] font-semibold text-neutral-900">{g.service.replace(/^Azure /, "")}</span>
                <span className="text-xs text-neutral-400">{g.tools.length} {g.tools.length === 1 ? "tool" : "tools"}</span>
              </button>
              {!isCollapsed &&
                g.tools.map((t) => (
                  <button key={t.toolId} type="button" onClick={() => onSelect(t.toolId)} className={cn(item(selectedId === t.toolId), "pl-6")} title={`${t.name} · ${t.status}`}>
                    <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", STATUS_DOT[t.status])} />
                    <span className="flex-1 truncate">{t.name}</span>
                    {t.toolId === ticketToolId && <span className="rounded bg-red-50 px-1 text-[10px] font-semibold text-red-700">ticket</span>}
                    {editedIds.has(t.toolId) && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" title="Edited in this revision" />}
                  </button>
                ))}
            </div>
          );
        })}
        {q && !groups.length && <p className="px-2 py-4 text-center text-xs text-neutral-500">No tools match “{query}”.</p>}
      </nav>
      <div className="border-t border-neutral-200 p-3">
        <button
          type="button"
          onClick={onAdd}
          className="flex h-9 w-full items-center justify-center gap-1.5 rounded-md border border-neutral-300 bg-white text-sm font-medium text-neutral-700 shadow-[0_1px_2px_rgb(0_0_0/0.04)] hover:bg-neutral-50"
        >
          <Plus className="h-4 w-4" /> Add tool
        </button>
      </div>
    </div>
  );
}
