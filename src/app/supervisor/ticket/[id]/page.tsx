import { TicketReview } from "@/components/ticket-review/ticket-review";

export default async function TicketReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <TicketReview ticketId={decodeURIComponent(id)} />;
}
