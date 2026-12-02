import Link from "next/link";
import { ArrowRight, Bell, CalendarDays, ChevronDown, Sparkles } from "lucide-react";
import { BalanceCard } from "@/components/BalanceCard";
import { LinerCard } from "@/components/LinerCard";
import { STREAMS } from "@/lib/streams";
import { DemoBanner } from "@/components/DemoBanner";
import { getMyMessages, getResidentData } from "@/lib/data";
import { formatKes, formatKg, greeting, nextPickup, thisQuarter, verifiedGrams } from "@/lib/format";

export const dynamic = "force-dynamic"; // greeting and next pickup depend on the current time

export default async function HomePage() {
  const [{ resident, pickups, isDemo }, latest] = await Promise.all([getResidentData(), getMyMessages(1)]);
  // Dot on the bell when something arrived in the last 3 days.
  const hasRecentMessage = Boolean(latest[0] && Date.now() - latest[0].createdAt.getTime() < 3 * 24 * 3600 * 1000);
  const next = nextPickup(resident);
  const quarter = thisQuarter(pickups);

  return (
    <>
    {isDemo && <DemoBanner />}
    <main className="px-5 pb-36 pt-5">
      <header className="flex items-start justify-between">
        <div>
          <p className="text-[11px] text-muted">Your estate</p>
          <button className="flex items-center gap-1 text-sm font-bold">
            {resident.estate} · {resident.household}
            <ChevronDown className="size-4 text-accent-500" />
          </button>
        </div>
        <Link href="/messages" aria-label="Messages" className="relative flex size-10 items-center justify-center rounded-full bg-white ring-1 ring-line">
          <Bell className="size-5 text-brand-700" />
          {hasRecentMessage && <span className="absolute right-2.5 top-2.5 size-2 rounded-full bg-accent-500 ring-2 ring-white" />}
        </Link>
      </header>

      <h1 className="mt-5 text-[22px] font-bold leading-tight">
        {greeting()}, <span className="text-accent-500">{resident.firstName}</span>.
        <br />
        Let&apos;s turn waste into compost!
      </h1>

      <div className="mt-5">
        <BalanceCard balance={formatKes(resident.balanceCents)} verified={formatKg(verifiedGrams(quarter))} />
      </div>

      <section className="mt-6">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold">Your liners</h2>
          <Link href="/guide" className="text-xs font-semibold text-accent-600">
            What goes where?
          </Link>
        </div>
        <div className="no-scrollbar -mx-5 mt-3 flex gap-3 overflow-x-auto px-5 pb-2">
          {STREAMS.map((s) => (
            <LinerCard key={s} stream={s} />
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
          <p className="text-xs text-muted">Next pickup</p>
          <p className="text-sm font-bold">
            {next.label}, {next.dateText} · {next.time}
          </p>
        </div>
        <span className="rounded-full bg-stream-green-soft px-2.5 py-1 text-[11px] font-semibold text-stream-green">
          Green liner out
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
          <p className="text-base font-bold">Not sure where it goes?</p>
          <p className="mt-0.5 text-xs text-brand-100">Ask Taka, your AI helper, about sorting, pickups or credits.</p>
          <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-semibold text-brand-700">
            Ask Taka <ArrowRight className="size-3.5" />
          </span>
        </div>
      </Link>
    </main>
    </>
  );
}
