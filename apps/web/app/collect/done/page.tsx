import Link from "next/link";
import { notFound } from "next/navigation";
import { CircleCheck, MessageSquareText, TriangleAlert } from "lucide-react";
import { getPrisma } from "@takasmart/db";
import { INCIDENT_MESSAGE } from "@takasmart/core";
import { formatKg } from "@/lib/format";
import { getCollector } from "@/lib/collector";
import { CollectorHeader } from "../CollectorHeader";

export const dynamic = "force-dynamic";

export default async function PickupSavedPage({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const { e = "" } = await searchParams;
  const collector = await getCollector();
  if (!/^[0-9a-f-]{36}$/i.test(e)) notFound();
  const event = await getPrisma().collectionEvent.findUnique({
    where: { id: e },
    include: { household: true, incident: true },
  });
  if (!event || event.collectorId !== collector.id) notFound();

  const flagged = event.contaminated;
  return (
    <>
      <CollectorHeader title="Pickup saved" back="/collect" isDemo={collector.isDemo} />
      <main className="space-y-4 px-4 py-6">
        <section className="flex flex-col items-center rounded-3xl bg-white p-6 text-center ring-1 ring-line">
          {flagged ? (
            <TriangleAlert className="size-14 text-stream-hazardous" />
          ) : (
            <CircleCheck className="size-14 text-stream-green" />
          )}
          <p className="mt-3 text-2xl font-extrabold">{formatKg(event.weightG)}</p>
          <p className="text-sm text-muted">{event.household.unitLabel}</p>
          <p className={`mt-3 rounded-full px-3 py-1 text-xs font-semibold ${flagged ? "bg-stream-hazardous-soft text-stream-hazardous" : "bg-stream-green-soft text-stream-green"}`}>
            {flagged ? "Flagged: doesn't count toward credits" : "Verified: counts toward credits"}
          </p>
        </section>

        {event.incident && (
          <section className="flex gap-3 rounded-2xl bg-accent-100 p-4">
            <MessageSquareText className="size-5 shrink-0 text-accent-600" />
            <div className="text-sm">
              <p className="font-semibold">The resident will get: {INCIDENT_MESSAGE[event.incident.level]}</p>
              <p className="mt-1 text-xs text-muted">Messages are simulated until WhatsApp/SMS is connected.</p>
            </div>
          </section>
        )}

        <Link href="/collect/scan" className="flex h-14 items-center justify-center rounded-2xl bg-brand-700 text-base font-bold text-white">
          Scan next liner
        </Link>
        <Link href="/collect" className="flex h-14 items-center justify-center rounded-2xl bg-white text-base font-bold text-brand-700 ring-1 ring-line">
          Back to route
        </Link>
      </main>
    </>
  );
}
