import { getHouseholdRows, getManager, pickManagedEstate } from "@/lib/manager";
import { formatKes, formatKg } from "@/lib/format";
import { EstatePicker, NoEstate } from "../EstatePicker";

export const dynamic = "force-dynamic";
export const metadata = { title: "Households · TakaSmart manager" };

export default async function HouseholdsPage({ searchParams }: { searchParams: Promise<{ estate?: string }> }) {
  const { estate: estateId } = await searchParams;
  const manager = await getManager();
  const estate = pickManagedEstate(manager, estateId);
  if (!estate) return <NoEstate />;
  const rows = await getHouseholdRows(estate.id);
  const date = (d: Date) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Africa/Nairobi" }).format(d);

  return (
    <>
      <EstatePicker estates={manager.estates} current={estate.id} base="/manage/households" />
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-extrabold">Households</h1>
          <p className="text-sm text-muted">{rows.length} households · kg and flags for the last 28 days</p>
        </div>
        <a href={`/manage/export/households?estate=${estate.id}`} className="rounded-lg bg-white px-3 py-2 text-xs font-semibold text-brand-700 ring-1 ring-line">
          Download CSV
        </a>
      </div>
      <div className="mt-4 overflow-x-auto rounded-2xl bg-white ring-1 ring-line">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-line text-xs text-muted">
            <tr>
              <th className="px-4 py-3 font-semibold">Unit</th>
              <th className="px-4 py-3 font-semibold">Residents</th>
              <th className="px-4 py-3 font-semibold">Liner</th>
              <th className="px-4 py-3 font-semibold">Last pickup</th>
              <th className="px-4 py-3 text-right font-semibold">Verified kg</th>
              <th className="px-4 py-3 text-right font-semibold">Flags</th>
              <th className="px-4 py-3 text-right font-semibold">Credits</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((h) => (
              <tr key={h.id} className={h.status !== "active" ? "text-muted" : ""}>
                <td className="px-4 py-2.5 font-semibold">{h.unitLabel}</td>
                <td className="px-4 py-2.5">{h.residents.length ? h.residents.join(", ") : <span className="text-muted">Not enrolled</span>}</td>
                <td className="px-4 py-2.5 font-mono text-xs">{h.linerCode ?? "–"}</td>
                <td className="px-4 py-2.5">{h.lastPickup ? date(h.lastPickup) : <span className="text-muted">Never</span>}</td>
                <td className="px-4 py-2.5 text-right tabular-nums">{h.verifiedG ? formatKg(h.verifiedG) : "–"}</td>
                <td className={`px-4 py-2.5 text-right tabular-nums ${h.flags ? "font-semibold text-stream-hazardous" : ""}`}>{h.flags || "–"}</td>
                <td className="px-4 py-2.5 text-right tabular-nums">{h.balanceCents ? formatKes(h.balanceCents) : "–"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
