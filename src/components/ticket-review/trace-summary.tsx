import { Wrench } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { CAPABILITY_LABELS } from "@/lib/simulation-engine";
import type { AIResponse } from "@/types";

export function TraceSummary({ response }: { response: AIResponse }) {
  const trace = response.trace;
  if (!trace) return null;
  return (
    <div className="space-y-1.5 border-t border-neutral-100 pt-2.5 text-[11px] text-neutral-500">
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <Wrench className="h-3 w-3" />
        {trace.tool ? (
          <>
            <span className="font-mono font-medium text-neutral-700">{trace.tool.name}</span>
            {trace.tool.confidence < 1 && <span>{Math.round(trace.tool.confidence * 100)}% match</span>}
          </>
        ) : (
          <span>No tool matched</span>
        )}
        <span>· v{trace.configurationVersion}</span>
      </p>
      {trace.capabilities.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {trace.capabilities.map((c) => <Badge key={c} tone="neutral">{CAPABILITY_LABELS[c]}</Badge>)}
        </div>
      )}
      {trace.notes.map((n) => <p key={n} className="text-amber-700">{n}</p>)}
    </div>
  );
}
