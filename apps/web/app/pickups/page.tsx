import Link from "next/link";
import { CalendarDays, ChevronRight, MapPin, TriangleAlert } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { StreamIcon } from "@/components/StreamIcon";
import { streamMeta } from "@/lib/streams";
import { DemoBanner } from "@/components/DemoBanner";
import { getResidentData } from "@/lib/data";
import { formatDate, formatKg, nextPickup, verifiedGrams } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function PickupsPage() {
  const { resident, pickups, isDemo } = await getResidentData();
  const next = nextPickup(resident);
  const warnings = pickups.filter((p) => p.contaminated).length;

  return (
    <>
    {isDemo && <DemoBanner />}
    <main className="px-5 pb-36 pt-3">
      <PageHeader title="Pickups" />

      {/* Next pickup: the inspo's "Pickup Address" block */}
      <section className="mt-3 rounded-3xl bg-white p-4 ring-1 ring-line">
        <div className="flex items-center justify-between">
          <p className="text-sm font-bold">Next pickup</p>
          <span className="rounded-full bg-accent-100 px-2.5 py-1 text-[11px] font-semibold text-accent-600">
            {next.daysAway === 0 ? "Today" : `In ${next.daysAway} day${next.daysAway > 1 ? "s" : ""}`}
          </span>
        </div>
        <div className="mt-3 flex items-start gap-2.5">
          <CalendarDays className="mt-0.5 size-4 shrink-0 text-brand-600" />
          <p className="text-sm">
            <span className="font-semibold">{next.label}, {next.dateText}</span> from {next.time}
          </p>
        </div>
        <div className="mt-2 flex items-start gap-2.5">
          <MapPin className="mt-0.5 size-4 shrink-0 text-accent-500" />
          <p className="text-sm text-muted">{resident.address}</p>
        </div>
        <p className="mt-3 rounded-xl bg-brand-50 px-3 py-2 text-xs text-brand-800">
          Put your tied green liner outside the door by {next.time}. Your collector scans liner {resident.linerQr} and weighs it.
        </p>
      </section>

      {/* Summary */}
      <section className="mt-4 grid grid-cols-3 gap-2">
        {[
          { label: "Pickups", value: String(pickups.length) },
          { label: "Verified", value: formatKg(verifiedGrams(pickups)) },
          { label: "Warnings", value: String(warnings) },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl bg-white p-3 text-center ring-1 ring-line">
            <p className="text-lg font-extrabold text-brand-700">{s.value}</p>
            <p className="text-[11px] text-muted">{s.label}</p>
          </div>
        ))}
      </section>

      <h2 className="mt-6 text-base font-bold">History</h2>
      <ul className="mt-3 space-y-3">
        {pickups.map((p) => {
          const m = streamMeta[p.stream];
          return (
            <li key={p.id}>
              <Link href={`/pickups/${p.id}`} className="flex items-center gap-3 rounded-2xl bg-white p-3 ring-1 ring-line">
                <span className={`flex size-11 items-center justify-center rounded-xl ${m.soft}`}>
                  <StreamIcon stream={p.stream} className={`size-5 ${m.text}`} />
                </span>
                <div className="flex-1">
                  <p className="text-sm font-semibold">{formatDate(p.collectedAt, { weekday: "short", day: "numeric", month: "short" })}</p>
                  <p className="text-xs text-muted">
                    {m.name} liner · {p.collector}
                  </p>
                </div>
                <div className="text-right">
                  <p className={`text-sm font-bold ${p.contaminated ? "text-muted line-through" : "text-brand-700"}`}>{formatKg(p.weightG)}</p>
                  {p.contaminated ? (
                    <p className="flex items-center justify-end gap-1 text-[11px] font-semibold text-stream-hazardous">
                      <TriangleAlert className="size-3" /> Warning
                    </p>
                  ) : (
                    <p className="text-[11px] font-semibold text-stream-green">Verified</p>
                  )}
                </div>
                <ChevronRight className="size-4 text-muted" />
              </Link>
            </li>
          );
        })}
      </ul>
    </main>
    </>
  );
}
