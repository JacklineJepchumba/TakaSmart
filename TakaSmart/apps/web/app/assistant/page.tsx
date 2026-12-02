import { resident } from "@/lib/demo-data";
import { Chat } from "./Chat";

export default async function AssistantPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  return <Chat firstName={resident.firstName} initialQuestion={q?.slice(0, 300)} />;
}
