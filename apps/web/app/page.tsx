import Link from "next/link";
import { ArrowRight, Bell, CalendarDays, ChevronDown, Sparkles } from "lucide-react";
import { BalanceCard } from "@/components/BalanceCard";
import { LinerCard } from "@/components/LinerCard";
import { STREAMS } from "@/lib/streams";
import { DemoBanner } from "@/components/DemoBanner";
import { getMyMessages, getResidentData } from "@/lib/data";
import { formatKes, formatKg, greeting, nextPickup, thisQuarter, verifiedGrams } from "@/lib/format";
import { getLang } from "@/lib/lang";
import { t } from "@/lib/i18n";

export const dynamic = "force-dynamic"; // greeting and next pickup depend on the current time

export default async function HomePage() {
  const [{ resident, pickups, isDemo }, latest, lang] = await Promise.all([getResidentData(), getMyMessages(1), getLang()]);
  // Dot on the bell when something arrived in the last 3 days.
  const hasRecentMessage = Boolean(latest[0] && Date.now() - latest[0].createdAt.getTime() < 3 * 24 * 3600 * 1000);
  const next = nextPickup(resident, new Date(), lang);
  const quarter = thisQuarter(pickups);

  return (
    <>
    {isDemo && <DemoBanner lang={lang} />}
    <main className="px-5 pb-36 pt-5">
      <header className="flex items-start justify-between">
        <div>
          <p className="text-[11px] text-muted">{t(lang, "home.estate")}</p>
          <button className="flex items-center gap-1 text-sm font-bold">
            {resident.estate} · {resident.household}
            <ChevronDown className="size-4 text-accent-500" />
          </button>
        </div>
        <Link href="/messages" aria-label={t(lang, "messages.title")} className="relative flex size-10 items-center justify-center rounded-full bg-white ring-1 ring-line">
          <Bell className="size-5 text-brand-700" />
          {hasRecentMessage && <span className="absolute right-2.5 top-2.5 size-2 rounded-full bg-accent-500 ring-2 ring-white" />}
        </Link>
      </header>

      <h1 className="mt-5 text-[22px] font-bold leading-tight">
        {greeting(new Date(), lang)}, <span className="text-accent-500">{resident.firstName}</span>.
        <br />
        {t(lang, "home.tagline")}
      </h1>

      <div className="mt-5">
        <BalanceCard
          balance={formatKes(resident.balanceCents)}
          labels={{
            credits: t(lang, "home.credits"),
            verified: t(lang, "home.verified", { kg: formatKg(verifiedGrams(quarter)) }),
            redeem: t(lang, "home.redeem"),
            history: t(lang, "home.history"),
            guide: t(lang, "home.sortGuide"),
            show: t(lang, "home.show"),
            hide: t(lang, "home.hide"),
          }}
        />
      </div>

      <section className="mt-6">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold">{t(lang, "home.liners")}</h2>
          <Link href="/guide" className="text-xs font-semibold text-accent-600">
            {t(lang, "home.whatGoesWhere")}
          </Link>
        </div>
        <div className="no-scrollbar -mx-5 mt-3 flex gap-3 overflow-x-auto px-5 pb-2">
          {STREAMS.map((s) => (
            <LinerCard key={s} stream={s} lang={lang} />
          ))}
        </div>
      </section>

      <Link
        href="/pickups"
        className="mt-4 flex items-center gap-3 rounded-2xl bg-white p-4 ring-1 ring-line"
      >
        <span className="flex size-11 items-center justify-center rounded-xl bg-brand-100">
          <CalendarDays className="size-5 text-brand-700" />
        </span>
        <div className="flex-1">
          <p className="text-xs text-muted">{t(lang, "home.nextPickup")}</p>
          <p className="text-sm font-bold">
            {next.label}, {next.dateText} · {next.time}
          </p>
        </div>
        <span className="rounded-full bg-stream-green-soft px-2.5 py-1 text-[11px] font-semibold text-stream-green">
          {t(lang, "home.linerOut")}
        </span>
      </Link>

      <Link
        href="/assistant"
        className="mt-4 flex items-center gap-4 overflow-hidden rounded-3xl bg-brand-700 p-4 text-white"
      >
        <span className="rings flex size-[72px] shrink-0 items-center justify-center rounded-2xl bg-brand-600">
          <Sparkles className="size-8 text-accent-400" />
        </span>
        <div className="flex-1">
          <p className="text-base font-bold">{t(lang, "home.askTitle")}</p>
          <p className="mt-0.5 text-xs text-brand-100">{t(lang, "home.askBody")}</p>
          <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-semibold text-brand-700">
            {t(lang, "nav.ask")} <ArrowRight className="size-3.5" />
          </span>
        </div>
      </Link>
    </main>
    </>
  );
}
