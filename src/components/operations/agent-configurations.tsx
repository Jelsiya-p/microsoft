"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { ConfigStatusBadge } from "@/components/ui/status-badge";
import { useWorkflow } from "@/hooks/use-workflow";
import { formatDateTime } from "@/lib/utils";
import type { AgentConfiguration } from "@/types";

function VersionRow({ config, active }: { config: AgentConfiguration; active: boolean }) {
  const { state } = useWorkflow();
  const [open, setOpen] = useState(active);
  const linked = state.evaluations.filter((e) => config.linkedEvaluationIds.includes(e.evaluationId));
  return (
    <li className="rounded-lg border border-neutral-200 bg-white">
      <button type="button" onClick={() => setOpen((o) => !o)} className="flex w-full items-center gap-3 px-4 py-3 text-left">
        {open ? <ChevronDown className="h-4 w-4 text-neutral-400" /> : <ChevronRight className="h-4 w-4 text-neutral-400" />}
        <span className="text-lg font-semibold text-neutral-900">v{config.version}</span>
        <ConfigStatusBadge status={config.status} />
        {active && <Badge tone="brand">Active</Badge>}
        <span className="ml-auto text-xs text-neutral-500">{config.approvedBy ?? "—"} · {formatDateTime(config.updatedAt)}</span>
      </button>
      {open && (
        <div className="space-y-3 border-t border-neutral-100 px-4 py-3 text-sm">
          <p className="text-neutral-700">{config.changeSummary || "No change summary."}</p>
          {config.basedOnVersion && <p className="text-xs text-neutral-500">Based on v{config.basedOnVersion}</p>}
          {linked.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-neutral-600">Linked supervisor feedback</p>
              <ul className="mt-1 space-y-1 text-xs text-neutral-700">
                {linked.map((e) => <li key={e.evaluationId}><span className="font-mono font-semibold">{e.ticketId}</span> · {e.failureReason}: “{e.feedback}”</li>)}
              </ul>
            </div>
          )}
          <div>
            <p className="text-xs font-semibold text-neutral-600">Tools ({config.tools.filter((t) => t.status === "active").length} active of {config.tools.length})</p>
            <ul className="mt-1 space-y-1 text-xs">
              {config.tools.map((t) => (
                <li key={t.toolId} className={t.status === "inactive" ? "text-neutral-400 line-through" : "text-neutral-700"}>
                  <span className="font-mono font-semibold">{t.name}</span> — {t.azureService} · {t.instructions.length} instruction(s) · {t.status}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </li>
  );
}

export function AgentConfigurations() {
  const { state, activeConfiguration } = useWorkflow();
  const versions = [...state.configurations].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-6 py-6">
      <PageHeader eyebrow="Agents" title="Agent configurations" description="Version history for asi-support-agent in the mock environment, with linked feedback and an activity log." />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(280px,2fr)]">
        <ul className="space-y-3">
          {versions.map((c) => <VersionRow key={c.configurationId} config={c} active={c.configurationId === activeConfiguration.configurationId} />)}
        </ul>
        <Card>
          <CardHeader title="Activity log" description="Evaluations and configuration events." />
          <CardBody>
            <ol className="space-y-3">
              {state.activity.slice(0, 30).map((a) => (
                <li key={a.activityId} className="border-l-2 border-brand-200 pl-3 text-xs">
                  <p className="text-neutral-800">{a.message}</p>
                  <p className="text-neutral-400">{a.actor} · {formatDateTime(a.at)}</p>
                </li>
              ))}
            </ol>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
