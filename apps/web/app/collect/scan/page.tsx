import { getCollector } from "@/lib/collector";
import { CollectorHeader } from "../CollectorHeader";
import { Scanner } from "./Scanner";

export const dynamic = "force-dynamic";
export const metadata = { title: "Scan liner · TakaSmart" };

export default async function ScanPage() {
  const collector = await getCollector();
  return (
    <>
      <CollectorHeader title="Scan liner" subtitle="QR sticker on the green liner" back="/collect" isDemo={collector.isDemo} />
      <main className="px-4 py-5">
        <Scanner />
      </main>
    </>
  );
}
