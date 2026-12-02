import { Coins, Gift, Info } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { DemoBanner } from "@/components/DemoBanner";
import { getResidentData } from "@/lib/data";
import { getCreditsView } from "@/lib/credits";
import { formatKes } from "@/lib/format";
import { getLang } from "@/lib/lang";
import { locale } from "@/lib/i18n";
import { RewardButton } from "./RewardButton";

export const dynamic = "force-dynamic";
export const metadata = { title: "Credits · TakaSmart" };

const TEXT = {
  en: {
    title: "Credits and rewards",
    balance: "Your balance",
    reserved: "{amount} set aside for requests waiting for approval",
    how: "Credits come from compost sales: 15% of the net revenue is shared between households by verified kg of green liner waste. Flagged pickups don't count, but never cost you anything.",
    rewards: "Rewards",
    request: "Request",
    requested: "Requested",
    myRequests: "Your requests",
    history: "History",
    earned: "Credits for {period}",
    redeemed: "Reward",
    adjusted: "Adjustment",
    none: "No credits yet. They are added after compost from your estate is sold.",
    demo: "In the demo without a database, requests are switched off.",
    status: { requested: "Waiting", approved: "Approved", fulfilled: "Delivered", rejected: "Not approved" },
  },
  sw: {
    title: "Mikopo na zawadi",
    balance: "Salio lako",
    reserved: "{amount} zimewekwa kando kwa maombi yanayosubiri",
    how: "Mikopo inatoka kwenye mauzo ya mboji: asilimia 15 ya mapato halisi hugawanywa kati ya kaya kwa kilo zilizothibitishwa za mfuko wa kijani. Ukusanyaji wenye onyo hauhesabiwi, lakini haukugharimu chochote.",
    rewards: "Zawadi",
    request: "Omba",
    requested: "Imeombwa",
    myRequests: "Maombi yako",
    history: "Historia",
    earned: "Mikopo ya {period}",
    redeemed: "Zawadi",
    adjusted: "Marekebisho",
    none: "Bado hakuna mikopo. Inaongezwa baada ya mboji ya mtaa wako kuuzwa.",
    demo: "Kwenye majaribio bila hifadhidata, maombi yamezimwa.",
    status: { requested: "Inasubiri", approved: "Imekubaliwa", fulfilled: "Imefikishwa", rejected: "Haikukubaliwa" },
  },
} as const;

const STATUS_CLS: Record<string, string> = {
  requested: "bg-accent-100 text-accent-600",
  approved: "bg-stream-green-soft text-stream-green",
  fulfilled: "bg-brand-100 text-brand-700",
  rejected: "bg-stream-black-soft text-muted",
};

export default async function CreditsPage() {
  const [{ isDemo }, view, lang] = await Promise.all([getResidentData(), getCreditsView(), getLang()]);
  const tx = TEXT[lang];
  const available = view.balanceCents - view.reservedCents;
  const date = (d: Date) => new Intl.DateTimeFormat(locale(lang), { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Nairobi" }).format(d);

  return (
    <>
      {isDemo && <DemoBanner lang={lang} />}
      <main className="px-5 pb-36 pt-3">
        <PageHeader title={tx.title} back="/profile" />

        <section className="mt-3 rounded-3xl bg-gradient-to-b from-white to-brand-50 p-5 text-center ring-1 ring-line">
          <p className="text-sm text-muted">{tx.balance}</p>
          <p className="mt-1 text-[32px] font-extrabold">{formatKes(view.balanceCents)}</p>
          {view.reservedCents > 0 && (
            <p className="mt-1 text-xs text-accent-600">{tx.reserved.replace("{amount}", formatKes(view.reservedCents))}</p>
          )}
        </section>
        <p className="mt-3 flex gap-2 rounded-2xl bg-brand-50 p-3 text-xs text-brand-800">
          <Info className="size-4 shrink-0" /> {tx.how}
        </p>

        <h2 className="mt-6 text-base font-bold">{tx.rewards}</h2>
        <ul className="mt-2 space-y-2">
          {view.rewards.map((r) => (
            <li key={r.id} className="flex items-center gap-3 rounded-2xl bg-white p-3.5 ring-1 ring-line">
              <span className="flex size-10 items-center justify-center rounded-xl bg-stream-green-soft">
                <Gift className="size-5 text-stream-green" />
              </span>
              <div className="flex-1">
                <p className="text-sm font-semibold">{r.name}</p>
                <p className="text-xs text-muted">{formatKes(r.costCents)}</p>
              </div>
              <RewardButton rewardId={r.id} disabled={!view.canRequest || r.costCents > available} label={tx.request} done={tx.requested} />
            </li>
          ))}
        </ul>
        {!view.canRequest && <p className="mt-2 text-xs text-muted">{tx.demo}</p>}

        {view.requests.length > 0 && (
          <>
            <h2 className="mt-6 text-base font-bold">{tx.myRequests}</h2>
            <ul className="mt-2 divide-y divide-line rounded-2xl bg-white ring-1 ring-line">
              {view.requests.map((r) => (
                <li key={r.id} className="flex items-center gap-3 px-4 py-3">
                  <div className="flex-1">
                    <p className="text-sm font-semibold">{r.name}</p>
                    <p className="text-xs text-muted">{date(r.createdAt)}</p>
                  </div>
                  <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${STATUS_CLS[r.status]}`}>{tx.status[r.status]}</span>
                </li>
              ))}
            </ul>
          </>
        )}

        <h2 className="mt-6 text-base font-bold">{tx.history}</h2>
        {view.ledger.length === 0 ? (
          <p className="mt-2 rounded-2xl bg-white p-4 text-sm text-muted ring-1 ring-line">{tx.none}</p>
        ) : (
          <ul className="mt-2 divide-y divide-line rounded-2xl bg-white ring-1 ring-line">
            {view.ledger.map((l) => (
              <li key={l.id} className="flex items-center gap-3 px-4 py-3">
                <Coins className={`size-5 ${l.amountCents >= 0 ? "text-accent-500" : "text-muted"}`} />
                <div className="flex-1">
                  <p className="text-sm font-semibold">
                    {l.type === "earn" ? tx.earned.replace("{period}", l.label) : l.type === "redeem" ? `${tx.redeemed}: ${l.label}` : tx.adjusted}
                  </p>
                  <p className="text-xs text-muted">{date(l.createdAt)}</p>
                </div>
                <div className="text-right">
                  <p className={`text-sm font-bold ${l.amountCents >= 0 ? "text-stream-green" : "text-ink"}`}>
                    {l.amountCents >= 0 ? "+" : "−"}
                    {formatKes(Math.abs(l.amountCents)).replace("KES ", "")}
                  </p>
                  <p className="text-[11px] text-muted">{formatKes(l.balanceAfterCents)}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  );
}
