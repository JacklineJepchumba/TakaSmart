import Link from "next/link";
import { ArrowRight, CircleAlert, Gift, Home, Percent, Scale, TriangleAlert } from "lucide-react";
import { getEstateStats, getManager, pickManagedEstate } from "@/lib/manager";
import { formatKg } from "@/lib/format";
import { WeeklyBars } from "@/components/WeeklyBars";
import { EstatePicker, NoEstate } from "./EstatePicker";

export const dynamic = "force-dynamic";
export const metadata = { title: "Overview · TakaSmart manager" };

const WEEKDAY = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default async function OverviewPage({ searchParams }: { searchParams: Promise<{ estate?: string }> }) {
  const { estate: estateId } = await searchParams;
  const manager = await getManager();
  const estate = pickManagedEstate(manager, estateId);
  if (!estate) return <NoEstate />;
  const s = await getEstateStats(estate.id);

  const tiles = [
    { label: "Households taking part", value: `${s.participationPct}%`, sub: `${s.participating} of ${s.households} in ${s.windowDays} days`, Icon: Home },
    { label: "Verified compost waste", value: formatKg(s.verifiedG), sub: `last ${s.windowDays} days`, Icon: Scale },
    { label: "Contamination rate", value: `${s.contaminationPct}%`, sub: `${s.flagged} of ${s.pickups} pickups flagged`, Icon: Percent },
  ];

  return (
    <>
      <EstatePicker estates={manager.estates} current={estate.id} base="/manage" />
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-extrabold">{estate.name}</h1>
          <p className="text-sm text-muted">
            {estate.address} · collection every {WEEKDAY[estate.collectionDay]} at {estate.collectionTime}
          </p>
        </div>
      </div>

      <section className="mt-5 grid gap-3 sm:grid-cols-3">
        {tiles.map(({ label, value, sub, Icon }) => (
          <div key={label} className="rounded-2xl bg-white p-4 ring-1 ring-line">
            <p className="flex items-center gap-2 text-xs font-semibold text-muted">
              <Icon className="size-4 text-brand-600" /> {label}
            </p>
            <p className="mt-2 text-3xl font-extrabold text-ink">{value}</p>
            <p className="mt-0.5 text-xs text-muted">{sub}</p>
          </div>
        ))}
      </section>

      {(s.pendingRedemptions > 0 || s.toReview > 0) && (
        <section className="mt-3 grid gap-3 sm:grid-cols-2">
          {s.pendingRedemptions > 0 && (
            <Link href="/manage/redemptions" className="flex items-center gap-3 rounded-2xl bg-accent-100 p-4 text-sm font-semibold text-accent-600">
              <Gift className="size-5" /> {s.pendingRedemptions} reward request{s.pendingRedemptions > 1 ? "s" : ""} waiting
              <ArrowRight className="ml-auto size-4" />
            </Link>
          )}
          {s.toReview > 0 && (
            <Link href="/manage/rules" className="flex items-center gap-3 rounded-2xl bg-brand-50 p-4 text-sm font-semibold text-brand-700">
              <CircleAlert className="size-5" /> {s.toReview} resident question{s.toReview > 1 ? "s" : ""} to review
              <ArrowRight className="ml-auto size-4" />
            </Link>
          )}
        </section>
      )}

      <section className="mt-3 rounded-2xl bg-white p-4 ring-1 ring-line">
        <h2 className="text-sm font-bold">Verified kg per week</h2>
        <p className="text-xs text-muted">Green liner weight from pickups that weren&apos;t flagged, last 8 weeks</p>
        <div className="mt-3">
          <WeeklyBars weeks={s.byWeek} />
        </div>
      </section>

      <p className="mt-3 flex items-center gap-2 text-xs text-muted">
        <TriangleAlert className="size-3.5" /> Flagged pickups never change credits; they just don&apos;t count toward verified kg.
      </p>
    </>
  );
}
