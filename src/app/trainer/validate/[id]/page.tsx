import { ValidationPublishing } from "@/components/playground/validation-publishing";

export default async function ValidatePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ValidationPublishing key={id} ticketId={decodeURIComponent(id)} />;
}
