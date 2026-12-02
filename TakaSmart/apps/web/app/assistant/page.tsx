import { getResidentData } from "@/lib/data";
import { Chat } from "./Chat";

export default async function AssistantPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const { resident } = await getResidentData();
  return <Chat firstName={resident.firstName} initialQuestion={q?.slice(0, 300)} />;
}
