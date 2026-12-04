import { BookOpen, ExternalLink, Headset, LayoutDashboard, Route, ShieldAlert, ShieldCheck, TriangleAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ACTION_LINKS_BY_ID } from "@/mock-data/action-links";
import { cn, formatDate } from "@/lib/utils";
import type { ActionLink, DestinationType, ValidationStatus } from "@/types";

export const DESTINATION_META: Record<DestinationType, { label: string; cta: string; icon: typeof BookOpen; accent: string }> = {
  portal: { label: "Azure Portal", cta: "Open Azure Portal", icon: LayoutDashboard, accent: "border-l-brand-500" },
  guided: { label: "Guided self-service", cta: "Start guided workflow", icon: Route, accent: "border-l-teal-500" },
  learn: { label: "Microsoft Learn", cta: "View documentation", icon: BookOpen, accent: "border-l-neutral-400" },
  escalation: { label: "Human escalation", cta: "Request human support", icon: Headset, accent: "border-l-amber-500" },
};

export function ValidationBadge({ status, lastVerifiedAt }: { status: ValidationStatus; lastVerifiedAt?: string }) {
  if (status === "verified")
    return (
      <Badge tone="success">
        <ShieldCheck className="h-3 w-3" /> Verified{lastVerifiedAt ? ` ${formatDate(lastVerifiedAt)}` : ""}
      </Badge>
    );
  if (status === "demo")
    return (
      <Badge tone="warning">
        <TriangleAlert className="h-3 w-3" /> Demo link
      </Badge>
    );
  return (
    <Badge tone="danger">
      <ShieldAlert className="h-3 w-3" /> Unverified
    </Badge>
  );
}

export function DestinationBadge({ type }: { type: DestinationType }) {
  const meta = DESTINATION_META[type];
  return (
    <Badge tone={type === "portal" ? "brand" : type === "escalation" ? "warning" : "neutral"}>
      <meta.icon className="h-3 w-3" /> {meta.label}
    </Badge>
  );
}

export function ActionLinkCard({ link, compact = false }: { link: ActionLink; compact?: boolean }) {
  const meta = DESTINATION_META[link.destinationType];
  const related = link.relatedLinkId ? ACTION_LINKS_BY_ID[link.relatedLinkId] : undefined;
  return (
    <div className={cn("rounded-md border border-l-4 border-neutral-200 bg-white", meta.accent, compact ? "p-3" : "p-4")}>
      <div className="flex flex-wrap items-center gap-1.5">
        <DestinationBadge type={link.destinationType} />
        <ValidationBadge status={link.validationStatus} lastVerifiedAt={link.lastVerifiedAt} />
      </div>
      <p className={cn("mt-2 font-semibold text-neutral-900", compact ? "text-sm" : "text-[15px]")}>{link.title}</p>
      <p className="mt-0.5 text-sm text-neutral-600">{link.description}</p>
      {!compact && (
        <dl className="mt-3 space-y-1.5 text-xs">
          {link.portalPath && (
            <div className="flex gap-2">
              <dt className="w-24 shrink-0 font-semibold text-neutral-500">Path</dt>
              <dd className="text-neutral-700">{link.portalPath.join(" › ")}</dd>
            </div>
          )}
          <div className="flex gap-2">
            <dt className="w-24 shrink-0 font-semibold text-neutral-500">Expected outcome</dt>
            <dd className="text-neutral-700">{link.expectedOutcome}</dd>
          </div>
          {link.requiredPermissions.length > 0 && (
            <div className="flex gap-2">
              <dt className="w-24 shrink-0 font-semibold text-neutral-500">Permissions</dt>
              <dd className="text-neutral-700">{link.requiredPermissions.join(" · ")}</dd>
            </div>
          )}
        </dl>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <a
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(
            "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold uppercase tracking-wide",
            link.destinationType === "learn" ? "border border-neutral-300 text-neutral-800 hover:bg-neutral-50" : "bg-brand-500 text-white hover:bg-brand-600",
            link.destinationType === "escalation" && "bg-amber-500 text-amber-950 hover:bg-amber-400",
          )}
        >
          {meta.cta} <ExternalLink className="h-3 w-3" />
        </a>
        {related && !compact && (
          <a href={related.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline">
            View official documentation <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </div>
      {link.validationStatus === "demo" && link.validationNote && !compact && (
        <p className="mt-2 text-[11px] text-amber-800">{link.validationNote}</p>
      )}
    </div>
  );
}

export function ActionLinkList({ links, compact = false }: { links: ActionLink[]; compact?: boolean }) {
  const actions = links.filter((l) => l.destinationType !== "learn");
  const docs = links.filter((l) => l.destinationType === "learn");
  if (!links.length) {
    return <p className="rounded-md border border-dashed border-neutral-300 px-3 py-2 text-xs text-neutral-500">No self-service actions or links were provided in this response.</p>;
  }
  return (
    <div className="space-y-3">
      {actions.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-neutral-500">Self-service actions</p>
          <div className={cn("grid gap-3", !compact && "lg:grid-cols-2")}>
            {actions.map((l) => <ActionLinkCard key={l.linkId} link={l} compact={compact} />)}
          </div>
        </div>
      )}
      {docs.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-neutral-500">Official documentation</p>
          <ul className="divide-y divide-neutral-100 rounded-md border border-neutral-200 bg-white">
            {docs.map((l) => (
              <li key={l.linkId} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
                <a href={l.url} target="_blank" rel="noopener noreferrer" className="flex min-w-0 items-center gap-2 text-sm font-medium text-brand-700 hover:underline">
                  <BookOpen className="h-3.5 w-3.5 shrink-0" /> <span className="truncate">{l.title}</span>
                </a>
                <ValidationBadge status={l.validationStatus} lastVerifiedAt={l.lastVerifiedAt} />
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="text-[11px] text-neutral-500">Links open in a new tab. No changes are made to Azure resources automatically – the customer stays in control.</p>
    </div>
  );
}
