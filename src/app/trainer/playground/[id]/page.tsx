import { TrainerWorkspace } from "@/components/playground/trainer-workspace";

export default async function TrainerTicketPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ticketId = decodeURIComponent(id);
  return <TrainerWorkspace key={ticketId} ticketId={ticketId === "sandbox" ? null : ticketId} />;
}
