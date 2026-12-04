import { Badge, type BadgeTone } from "./badge";
import type { ConfigurationStatus, TicketStatus } from "@/types";

const ticketStatus: Record<TicketStatus, { label: string; tone: BadgeTone }> = {
  pending_review: { label: "Awaiting review", tone: "brand" },
  passed: { label: "Passed", tone: "success" },
  failed: { label: "Failed", tone: "danger" },
  retrained: { label: "Retrained", tone: "purple" },
};

export function TicketStatusBadge({ status }: { status: TicketStatus }) {
  const s = ticketStatus[status];
  return <Badge tone={s.tone}>{s.label}</Badge>;
}

export const TICKET_STATUS_LABELS = Object.fromEntries(Object.entries(ticketStatus).map(([k, v]) => [k, v.label])) as Record<TicketStatus, string>;

const configStatus: Record<ConfigurationStatus, { label: string; tone: BadgeTone }> = {
  published: { label: "Published (mock)", tone: "success" },
  approved: { label: "Approved (mock)", tone: "success" },
  draft: { label: "Draft", tone: "warning" },
  rejected: { label: "Rejected", tone: "danger" },
  superseded: { label: "Superseded", tone: "neutral" },
};

export function ConfigStatusBadge({ status }: { status: ConfigurationStatus }) {
  const s = configStatus[status];
  return <Badge tone={s.tone}>{s.label}</Badge>;
}
