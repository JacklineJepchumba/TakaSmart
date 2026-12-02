import Link from "next/link";
import { CircleAlert, Home, QrCode } from "lucide-react";
import { formatKg } from "@/lib/format";
import { getCollector } from "@/lib/collector";
import { findLiner } from "@/lib/pickups";
import { CollectorHeader } from "../CollectorHeader";
import { PickupForm } from "./PickupForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Record pickup · TakaSmart" };

export default async function PickupPage({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const { code = "" } = await searchParams;
  const collector = await getCollector();
  const found = await findLiner(collector, code);

  if (!found.ok) {
    return (
      <>
        <CollectorHeader title="Liner not found" back="/collect/scan" isDemo={collector.isDemo} />
        <main className="space-y-4 px-4 py-6">
          <p className="flex gap-3 rounded-2xl bg-stream-hazardous-soft p-4 text-sm text-ink">
            <CircleAlert className="size-5 shrink-0 text-stream-hazardous" />
            {found.error}
          </p>
          <Link href="/collect/scan" className="flex h-14 items-center justify-center rounded-2xl bg-brand-700 font-bold text-white">
            Scan again
          </Link>
        </main>
      </>
    );
  }

  const { liner, household, estate, today } = found;
  return (
    <>
      <CollectorHeader title={household.unitLabel} subtitle={estate.name} back="/collect" isDemo={collector.isDemo} />
      <main className="space-y-4 px-4 pb-10 pt-4">
        <div className="flex items-center gap-3 rounded-2xl bg-brand-50 px-4 py-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-white">
            <Home className="size-5 text-brand-700" />
          </span>
          <div className="flex-1">
            <p className="text-sm font-bold">{household.unitLabel}</p>
            <p className="flex items-center gap-1 text-xs text-muted">
              <QrCode className="size-3.5" /> {liner.qrCode}
            </p>
          </div>
        </div>
        {today && (
          <p className="flex gap-2 rounded-2xl bg-accent-100 p-3 text-xs font-medium text-accent-600">
            <CircleAlert className="size-4 shrink-0" />
            Already collected today ({formatKg(today.weightG)}). Only save again if this is a second liner.
          </p>
        )}
        <PickupForm linerCode={liner.qrCode} />
      </main>
    </>
  );
}
