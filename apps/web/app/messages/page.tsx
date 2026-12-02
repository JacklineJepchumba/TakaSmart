import { BellRing, CircleAlert, Coins, Gift, HandHeart, MessageSquareText, Sprout } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { DemoBanner } from "@/components/DemoBanner";
import { getMyMessages, getResidentData } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata = { title: "Messages · TakaSmart" };

const ICONS: Record<string, { Icon: typeof BellRing; cls: string }> = {
  reminder_evening: { Icon: BellRing, cls: "bg-brand-100 text-brand-700" },
  reminder_morning: { Icon: BellRing, cls: "bg-brand-100 text-brand-700" },
  nudge_inactive: { Icon: HandHeart, cls: "bg-accent-100 text-accent-600" },
  impact_after_pickup: { Icon: Sprout, cls: "bg-stream-green-soft text-stream-green" },
  contamination_first: { Icon: CircleAlert, cls: "bg-accent-100 text-accent-600" },
  contamination_warning: { Icon: CircleAlert, cls: "bg-stream-hazardous-soft text-stream-hazardous" },
  credit_earned: { Icon: Coins, cls: "bg-accent-100 text-accent-600" },
  redemption_approved: { Icon: Gift, cls: "bg-stream-green-soft text-stream-green" },
  redemption_rejected: { Icon: Gift, cls: "bg-stream-black-soft text-ink" },
};

export default async function MessagesPage() {
  const [{ isDemo }, messages] = await Promise.all([getResidentData(), getMyMessages()]);
  return (
    <>
      {isDemo && <DemoBanner />}
      <main className="px-5 pb-36 pt-3">
        <PageHeader title="Messages" back="/" />
        <p className="mt-1 text-center text-xs text-muted">Reminders, thank-yous and sorting tips sent to your phone.</p>
        {messages.length === 0 ? (
          <div className="mt-10 flex flex-col items-center text-center text-muted">
            <MessageSquareText className="size-10 text-brand-200" />
            <p className="mt-3 text-sm">No messages yet. You&apos;ll get a reminder the evening before collection.</p>
          </div>
        ) : (
          <ul className="mt-4 space-y-3">
            {messages.map((m) => {
              const { Icon, cls } = ICONS[m.templateKey ?? ""] ?? { Icon: MessageSquareText, cls: "bg-brand-100 text-brand-700" };
              return (
                <li key={m.id} className="flex gap-3 rounded-2xl bg-white p-3.5 ring-1 ring-line">
                  <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${cls}`}>
                    <Icon className="size-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm leading-relaxed">{m.body}</p>
                    <p className="mt-1 text-[11px] text-muted">
                      {new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Nairobi", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(m.createdAt)}
                      {m.status === "simulated" ? " · simulated, not sent to your phone" : m.status === "failed" ? " · couldn't be delivered" : " · sent by SMS"}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </>
  );
}
