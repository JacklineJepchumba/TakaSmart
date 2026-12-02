import QRCode from "qrcode";
import { headers } from "next/headers";
import { getManager, pickManagedEstate } from "@/lib/manager";
import { getPrisma } from "@takasmart/db";
import { PrintButton } from "../(dash)/reports/PrintButton";

export const dynamic = "force-dynamic";
export const metadata = { title: "QR stickers · TakaSmart" };

/** Printable A4 sheet of liner QR codes (F14). Each code links to /l/<code>. */
export default async function QrSheetPage({ searchParams }: { searchParams: Promise<{ estate?: string }> }) {
  const { estate: estateId } = await searchParams;
  const manager = await getManager();
  const estate = pickManagedEstate(manager, estateId);
  if (!estate) return <p className="p-6">No estate.</p>;
  const h = await headers();
  const base = process.env.APP_BASE_URL?.replace(/\/$/, "") || `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
  const liners = await getPrisma().liner.findMany({ where: { active: true, household: { estateId: estate.id } }, include: { household: true } });
  liners.sort((a, b) => a.household.unitLabel.localeCompare(b.household.unitLabel, "en", { numeric: true }));
  const codes = await Promise.all(
    liners.map(async (l) => ({
      id: l.id,
      unit: l.household.unitLabel,
      code: l.qrCode,
      svg: await QRCode.toString(`${base}/l/${encodeURIComponent(l.qrCode)}`, { type: "svg", margin: 1, errorCorrectionLevel: "M", color: { dark: "#0f3a32", light: "#ffffff" } }),
    })),
  );

  return (
    <main className="mx-auto max-w-[210mm] bg-white p-6 print:p-0">
      <div className="mb-4 flex items-center justify-between print:hidden">
        <div>
          <h1 className="text-xl font-extrabold">{estate.name}: liner QR stickers</h1>
          <p className="text-xs text-muted">{codes.length} liners · links to {base}/l/…</p>
        </div>
        <PrintButton label="Print stickers" />
      </div>
      <div className="grid grid-cols-4 gap-3 print:gap-2">
        {codes.map((c) => (
          <div key={c.id} className="break-inside-avoid rounded-xl border border-dashed border-line p-2 text-center">
            <div className="mx-auto w-full max-w-[38mm]" dangerouslySetInnerHTML={{ __html: c.svg }} />
            <p className="mt-1 text-xs font-bold">{c.unit}</p>
            <p className="font-mono text-[10px] text-muted">{c.code}</p>
            <p className="text-[9px] text-brand-700">Green liner · TakaSmart</p>
          </div>
        ))}
      </div>
    </main>
  );
}
