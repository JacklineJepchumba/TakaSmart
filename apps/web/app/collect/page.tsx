import Link from "next/link";
import { ScanLine } from "lucide-react";
import { formatKg } from "@/lib/format";
import { getCollector } from "@/lib/collector";
import { getRoute } from "@/lib/pickups";
import { CollectorHeader } from "./CollectorHeader";
import { RouteList } from "./RouteList";
import { PendingSync } from "./PendingSync";

export const dynamic = "force-dynamic";
export const metadata = { title: "Today's route · TakaSmart" };

export default async function CollectorRoutePage({ searchParams }: { searchParams: Promise<{ estate?: string }> }) {
  const { estate: estateId } = await searchParams;
  const collector = await getCollector();
  const route = await getRoute(collector, estateId);
  const today = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Nairobi", weekday: "long", day: "numeric", month: "short" }).format(new Date());

  if (!route) {
    return (
      <>
        <CollectorHeader title={`Hi, ${collector.firstName}`} subtitle={today} isDemo={collector.isDemo} />
        <main className="px-4 py-6">
          <p className="rounded-2xl bg-white p-4 text-sm text-muted ring-1 ring-line">
            You aren&apos;t assigned to an estate yet. Ask your estate manager.
          </p>
        </main>
      </>
    );
  }

  const { estate, stops, summary } = route;
  const pct = summary.total ? Math.round((summary.collected / summary.total) * 100) : 0;

  return (
    <>
      <CollectorHeader title={estate.name} subtitle={`${today} · ${collector.name}`} isDemo={collector.isDemo} />
      <main className="space-y-4 px-4 pb-28 pt-4">
        {collector.estates.length > 1 && (
          <nav className="no-scrollbar flex gap-2 overflow-x-auto">
            {collector.estates.map((e) => (
              <Link
                key={e.id}
                href={`/collect?estate=${e.id}`}
                className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold ${
                  e.id === estate.id ? "bg-brand-700 text-white" : "bg-white text-brand-700 ring-1 ring-line"
                }`}
              >
                {e.name}
              </Link>
            ))}
          </nav>
        )}

        {/* Day summary */}
        <section className="rounded-3xl bg-white p-4 ring-1 ring-line">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-xs text-muted">Collected today</p>
              <p className="text-3xl font-extrabold text-brand-700">
                {summary.collected}
                <span className="text-lg font-bold text-muted"> / {summary.total}</span>
              </p>
            </div>
            <div className="text-right text-sm">
              <p className="font-bold">{formatKg(summary.grams)}</p>
              <p className={summary.flagged ? "font-semibold text-stream-hazardous" : "text-muted"}>
                {summary.flagged} flagged
              </p>
            </div>
          </div>
          <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-brand-50">
            <div className="h-full rounded-full bg-brand-500" style={{ width: `${pct}%` }} />
          </div>
        </section>

        <PendingSync />
        <RouteList stops={stops} />
        <Link href="/collect/offline" className="block text-center text-xs font-semibold text-brand-700 underline underline-offset-2">
          Weak signal? Record pickups offline
        </Link>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-20 mx-auto max-w-[440px] bg-gradient-to-t from-canvas via-canvas to-transparent px-4 pb-[max(env(safe-area-inset-bottom),16px)] pt-6">
        <Link
          href="/collect/scan"
          className="flex h-14 items-center justify-center gap-2 rounded-2xl bg-brand-700 text-base font-bold text-white shadow-lg shadow-brand-700/30"
        >
          <ScanLine className="size-6" /> Scan liner
        </Link>
      </div>
    </>
  );
}
