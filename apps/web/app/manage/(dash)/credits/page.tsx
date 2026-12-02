import { CircleAlert, CircleCheck } from "lucide-react";
import { getManager, pickManagedEstate } from "@/lib/manager";
import { listRuns, POOL_PCT, previewRun } from "@/lib/credit-runs";
import { formatKes, formatKg } from "@/lib/format";
import { EstatePicker, NoEstate } from "../EstatePicker";
import { confirmRunAction } from "../actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Credits · TakaSmart manager" };

type Search = { estate?: string; start?: string; end?: string; revenue?: string; error?: string; done?: string };

function lastMonth() {
  const now = new Date(Date.now() + 3 * 3600 * 1000);
  const first = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
  const last = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 0));
  return { start: first.toISOString().slice(0, 10), end: last.toISOString().slice(0, 10) };
}

export default async function CreditsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const q = await searchParams;
  const manager = await getManager();
  const estate = pickManagedEstate(manager, q.estate);
  if (!estate) return <NoEstate />;
  const runs = await listRuns(estate.id);
  const defaults = lastMonth();
  const start = q.start ?? defaults.start;
  const end = q.end ?? defaults.end;
  const preview = q.revenue ? await previewRun({ estateId: estate.id, periodStart: start, periodEnd: end, netRevenueKes: q.revenue }) : null;
  const d = (x: Date) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(x);

  return (
    <>
      <EstatePicker estates={manager.estates} current={estate.id} base="/manage/credits" />
      <h1 className="text-2xl font-extrabold">Credits</h1>
      <p className="text-sm text-muted">
        {POOL_PCT}% of net compost revenue is shared between households by verified kg. Flagged pickups don&apos;t count.
      </p>

      {q.error && <p className="mt-4 flex gap-2 rounded-xl bg-stream-hazardous-soft p-3 text-sm text-stream-hazardous"><CircleAlert className="size-4 shrink-0" />{q.error}</p>}
      {q.done && <p className="mt-4 flex gap-2 rounded-xl bg-stream-green-soft p-3 text-sm text-stream-green"><CircleCheck className="size-4 shrink-0" />Credits paid and households told.</p>}

      <section className="mt-5 rounded-2xl bg-white p-5 ring-1 ring-line">
        <h2 className="font-bold">New credit run</h2>
        <p className="text-xs text-muted">Enter what the compost sold for, after costs, for one period. You&apos;ll see every household&apos;s share before anything is paid.</p>
        <form method="get" className="mt-4 grid gap-3 sm:grid-cols-4">
          <input type="hidden" name="estate" value={estate.id} />
          <label className="text-xs font-semibold">From<input type="date" name="start" defaultValue={start} required className="mt-1 h-10 w-full rounded-lg bg-canvas px-2 text-sm ring-1 ring-line" /></label>
          <label className="text-xs font-semibold">To<input type="date" name="end" defaultValue={end} required className="mt-1 h-10 w-full rounded-lg bg-canvas px-2 text-sm ring-1 ring-line" /></label>
          <label className="text-xs font-semibold">Net revenue (KES)<input name="revenue" inputMode="decimal" defaultValue={q.revenue} placeholder="12,500" required className="mt-1 h-10 w-full rounded-lg bg-canvas px-2 text-sm ring-1 ring-line" /></label>
          <div className="flex items-end"><button className="h-10 w-full rounded-lg bg-brand-700 text-sm font-semibold text-white">Preview</button></div>
        </form>

        {preview && !preview.ok && <p className="mt-4 rounded-xl bg-stream-hazardous-soft p-3 text-sm text-stream-hazardous">{preview.error}</p>}
        {preview?.ok && (
          <div className="mt-5">
            <div className="grid gap-3 sm:grid-cols-4">
              {[
                ["Pool", formatKes(preview.poolCents)],
                ["Verified kg", formatKg(preview.totalGrams)],
                ["Paid to households", formatKes(preview.paidCents)],
                ["Carry-over", formatKes(preview.carryOverCents)],
              ].map(([k, v]) => (
                <div key={k} className="rounded-xl bg-brand-50 p-3"><p className="text-xs text-muted">{k}</p><p className="text-lg font-extrabold">{v}</p></div>
              ))}
            </div>
            {preview.rows.length === 0 ? (
              <p className="mt-4 text-sm text-muted">No verified pickups in this period, so nobody would be paid.</p>
            ) : (
              <div className="mt-4 max-h-96 overflow-auto rounded-xl ring-1 ring-line">
                <table className="w-full text-left text-sm">
                  <thead className="sticky top-0 bg-white text-xs text-muted"><tr><th className="px-3 py-2">Unit</th><th className="px-3 py-2">Paid to</th><th className="px-3 py-2 text-right">Verified kg</th><th className="px-3 py-2 text-right">Credit</th></tr></thead>
                  <tbody className="divide-y divide-line">
                    {preview.rows.map((r) => (
                      <tr key={r.householdId}>
                        <td className="px-3 py-2 font-semibold">{r.unitLabel}</td>
                        <td className="px-3 py-2">{r.payTo ? r.payTo.name : <span className="text-muted">No resident enrolled: stays in the pool</span>}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{formatKg(r.grams)}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{formatKes(r.amountCents)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <form action={confirmRunAction} className="mt-4 flex flex-wrap items-end gap-3">
              <input type="hidden" name="estateId" value={estate.id} />
              <input type="hidden" name="start" value={preview.periodStart} />
              <input type="hidden" name="end" value={preview.periodEnd} />
              <input type="hidden" name="revenue" value={(preview.netRevenueCents / 100).toFixed(2)} />
              <label className="flex-1 text-xs font-semibold">Note (optional)<input name="note" maxLength={300} placeholder="e.g. Sold 1.2 t to Green Farms" className="mt-1 h-10 w-full rounded-lg bg-canvas px-2 text-sm ring-1 ring-line" /></label>
              <button disabled={manager.isDemo || preview.paidCents === 0} className="h-10 rounded-lg bg-brand-700 px-4 text-sm font-semibold text-white disabled:bg-line disabled:text-muted">
                Pay {formatKes(preview.paidCents)} to {preview.rows.filter((r) => r.payTo && r.amountCents > 0).length} households
              </button>
            </form>
            <p className="mt-2 text-xs text-muted">Credits can&apos;t be undone once paid (the ledger is append-only). Each household gets a message.</p>
          </div>
        )}
      </section>

      <section className="mt-5 rounded-2xl bg-white ring-1 ring-line">
        <h2 className="px-5 pt-4 font-bold">Past runs</h2>
        {runs.length === 0 ? (
          <p className="px-5 pb-5 pt-2 text-sm text-muted">No credit runs yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="mt-2 w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-line text-xs text-muted"><tr><th className="px-5 py-2">Period</th><th className="px-3 py-2 text-right">Net revenue</th><th className="px-3 py-2 text-right">Pool</th><th className="px-3 py-2 text-right">Verified kg</th><th className="px-3 py-2 text-right">Households</th><th className="px-5 py-2 text-right">Carry-over</th></tr></thead>
              <tbody className="divide-y divide-line">
                {runs.map((r) => (
                  <tr key={r.id}>
                    <td className="px-5 py-2.5">{d(r.periodStart)} – {d(r.periodEnd)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{formatKes(r.netRevenueCents)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{formatKes(r.poolCents)} <span className="text-xs text-muted">({r.poolPct}%)</span></td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{formatKg(r.totalVerifiedG)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{r.households}</td>
                    <td className="px-5 py-2.5 text-right tabular-nums">{formatKes(r.carryOverCents)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
