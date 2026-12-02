import { requireCollectorSession } from "@/lib/session";
import { CollectorHeader } from "../CollectorHeader";
import { OfflineRecorder } from "./OfflineRecorder";

// No database calls here on purpose: the service worker caches this page so it opens with no signal.
export const dynamic = "force-dynamic";
export const metadata = { title: "Offline pickups · TakaSmart" };

export default async function OfflinePage() {
  const session = await requireCollectorSession();
  return (
    <>
      <CollectorHeader title="Offline pickups" subtitle="Saved on this phone, synced later" back="/collect" isDemo={session.demo} />
      <main className="px-4 pb-10 pt-4">
        <OfflineRecorder />
      </main>
    </>
  );
}
