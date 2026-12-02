import { MapPin } from "lucide-react";
import { getCollector } from "@/lib/collector";
import { CollectorHeader } from "./CollectorHeader";

export const dynamic = "force-dynamic";
export const metadata = { title: "Collector · TakaSmart" };

export default async function CollectorHome() {
  const collector = await getCollector();
  return (
    <>
      <CollectorHeader title={`Hi, ${collector.firstName}`} subtitle="Collector" isDemo={collector.isDemo} />
      <main className="space-y-3 px-4 py-5">
        <h2 className="text-sm font-bold text-muted">Your estates</h2>
        {collector.estates.length === 0 && (
          <p className="rounded-2xl bg-white p-4 text-sm text-muted ring-1 ring-line">
            You aren&apos;t assigned to an estate yet. Ask your estate manager.
          </p>
        )}
        {collector.estates.map((e) => (
          <div key={e.id} className="flex items-center gap-3 rounded-2xl bg-white p-4 ring-1 ring-line">
            <MapPin className="size-5 text-accent-500" />
            <div>
              <p className="font-semibold">{e.name}</p>
              <p className="text-xs text-muted">{e.address}</p>
            </div>
          </div>
        ))}
      </main>
    </>
  );
}
