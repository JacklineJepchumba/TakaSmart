import { getResidentData } from "@/lib/data";
import { getLang } from "@/lib/lang";
import { t } from "@/lib/i18n";
import { Chat } from "./Chat";

export default async function AssistantPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const [{ resident }, lang] = await Promise.all([getResidentData(), getLang()]);
  const text = {
    greeting: t(lang, "chat.greeting", { name: resident.firstName }),
    error: t(lang, "chat.error"),
    offline: t(lang, "chat.offline"),
    online: t(lang, "chat.online"),
    placeholder: t(lang, "chat.placeholder"),
    send: t(lang, "chat.send"),
    photo: t(lang, "chat.photo"),
    photoQuestion: t(lang, "chat.photoQuestion"),
    suggestions: (["chat.s1", "chat.s2", "chat.s3", "chat.s4", "chat.s5"] as const).map((k) => t(lang, k)),
  };
  return <Chat text={text} initialQuestion={q?.slice(0, 300)} />;
}
