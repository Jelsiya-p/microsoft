import { ArrowRight } from "lucide-react";
import { ActionLinkList } from "@/components/action-links/action-link-card";
import { ResponseContent } from "@/components/ticket-review/response-content";
import { TraceSummary } from "@/components/ticket-review/trace-summary";
import { Badge } from "@/components/ui/badge";
import { CAPABILITY_LABELS } from "@/lib/simulation-engine";
import type { AIResponse } from "@/types";

const selfService = (r: AIResponse) => r.actionLinks.filter((l) => l.destinationType !== "learn").length;

export function ResponseComparison({ before, after, beforeLabel, afterLabel }: { before: AIResponse; after: AIResponse; beforeLabel: string; afterLabel: string }) {
  const addedCaps = (after.trace?.capabilities ?? []).filter((c) => !before.trace?.capabilities.includes(c));
  const removedCaps = (before.trace?.capabilities ?? []).filter((c) => !after.trace?.capabilities.includes(c));
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 rounded-md bg-neutral-50 px-3 py-2 text-xs text-neutral-700">
        <span className="font-semibold">Change summary:</span>
        <span>Self-service actions {selfService(before)} <ArrowRight className="inline h-3 w-3" /> {selfService(after)}</span>
        <span>· Links {before.actionLinks.length} <ArrowRight className="inline h-3 w-3" /> {after.actionLinks.length}</span>
        <span>· Sections {before.content.length} <ArrowRight className="inline h-3 w-3" /> {after.content.length}</span>
        {addedCaps.map((c) => <Badge key={c} tone="success">+ {CAPABILITY_LABELS[c]}</Badge>)}
        {removedCaps.map((c) => <Badge key={c} tone="danger">− {CAPABILITY_LABELS[c]}</Badge>)}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Column label={beforeLabel} tone="before" response={before} />
        <Column label={afterLabel} tone="after" response={after} />
      </div>
    </div>
  );
}

function Column({ label, tone, response }: { label: string; tone: "before" | "after"; response: AIResponse }) {
  return (
    <div className={tone === "before" ? "rounded-lg border border-neutral-200 bg-neutral-50/50" : "rounded-lg border border-brand-300 bg-white"}>
      <p className={tone === "before" ? "border-b border-neutral-200 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-neutral-500" : "border-b border-brand-200 bg-brand-50 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-brand-700"}>
        {label}
      </p>
      <div className="space-y-3 p-4">
        <ResponseContent blocks={response.content} />
        <ActionLinkList links={response.actionLinks} compact />
        <TraceSummary response={response} />
      </div>
    </div>
  );
}
