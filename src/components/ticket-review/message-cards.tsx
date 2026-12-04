import { ExternalLink, Sparkles } from "lucide-react";
import { DESTINATION_META } from "@/components/action-links/action-link-card";
import { cn, formatDateTime } from "@/lib/utils";
import type { ActionLink, AIResponse, SupportTicket } from "@/types";
import { ResponseContent } from "./response-content";

const card = "rounded-xl border border-neutral-200/80 bg-white p-6 shadow-[0_1px_2px_rgb(0_0_0/0.04),0_8px_24px_-14px_rgb(0_69_120/0.16)]";

function initials(handle: string) {
  return handle.split(/[^a-zA-Z0-9]+/).filter(Boolean).map((p) => p[0]).join("").slice(0, 2).toUpperCase();
}

function MessageHeader({ avatar, name, meta, at }: { avatar: React.ReactNode; name: string; meta?: string; at: string }) {
  return (
    <div className="flex items-center gap-3">
      {avatar}
      <p className="min-w-0 flex-1 truncate text-[13px]">
        <span className="font-semibold text-neutral-900">{name}</span>
        {meta && <span className="ml-1.5 text-neutral-500">({meta})</span>}
      </p>
      <time className="shrink-0 text-xs text-neutral-500">{formatDateTime(at)}</time>
    </div>
  );
}

export function CustomerMessageCard({ ticket }: { ticket: SupportTicket }) {
  return (
    <article className={card}>
      <MessageHeader
        avatar={<span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-neutral-200 text-xs font-semibold text-neutral-600">{initials(ticket.askedBy)}</span>}
        name={ticket.askedBy}
        meta={ticket.source}
        at={ticket.createdAt}
      />
      <p className="mt-3 whitespace-pre-line pl-12 text-[14px] leading-relaxed text-neutral-800">{ticket.question}</p>
    </article>
  );
}

export function SelfServiceActions({ links, compact = false }: { links: ActionLink[]; compact?: boolean }) {
  if (!links.length) return null;
  return (
    <div className="mt-5 space-y-2.5">
      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-neutral-500">Self-service actions</p>
      {links.map((l) => {
        const meta = DESTINATION_META[l.destinationType];
        const escalation = l.destinationType === "escalation";
        return (
          <div key={l.linkId} className={cn("flex gap-3 rounded-lg border border-neutral-200 bg-neutral-50/70", compact ? "flex-col p-3" : "items-start p-3.5")}>
            <div className={cn("flex min-w-0 gap-3", !compact && "flex-1")}>
            <span className={escalation ? "flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-amber-50 text-amber-600" : "flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-brand-50 text-brand-600"}>
              <meta.icon className="h-4.5 w-4.5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-neutral-900">{l.title}</p>
              <p className="mt-0.5 text-[13px] text-neutral-600">{l.description}</p>
              {!compact && (
                <>
                  {l.portalPath && <p className="mt-1.5 text-xs text-neutral-500">{l.portalPath.join("  ›  ")}</p>}
                  <p className="mt-1 text-xs text-neutral-500">
                    <span className="font-medium text-neutral-600">Outcome:</span> {l.expectedOutcome}
                  </p>
                  {l.requiredPermissions.length > 0 && (
                    <p className="mt-0.5 text-xs text-neutral-500">
                      <span className="font-medium text-neutral-600">Requires:</span> {l.requiredPermissions.join(", ")}
                    </p>
                  )}
                </>
              )}
            </div>
            </div>
            <a
              href={l.url}
              target="_blank"
              rel="noopener noreferrer"
              className={
                cn(compact && "self-start ml-12", escalation
                  ? "inline-flex shrink-0 items-center gap-1.5 rounded-md border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-50"
                  : "inline-flex shrink-0 items-center gap-1.5 rounded-md bg-brand-500 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-brand-600")
              }
            >
              {meta.cta} <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        );
      })}
    </div>
  );
}

export function AgentMessageCard({ response }: { response: AIResponse }) {
  // Documentation links are omitted here; only actionable self-service destinations are shown.
  const actions = response.actionLinks.filter((l) => l.destinationType !== "learn");
  return (
    <article className={card}>
      <MessageHeader
        avatar={
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-brand-400 to-brand-700 text-white shadow-[0_4px_12px_-4px_rgb(0_120_212/0.6)]">
            <Sparkles className="h-4 w-4" />
          </span>
        }
        name="Azure Support AI"
        at={response.generatedAt}
      />
      <div className="mt-3 pl-12">
        <ResponseContent blocks={response.content} />
        <SelfServiceActions links={actions} />
      </div>
    </article>
  );
}
