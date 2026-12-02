import Link from "next/link";
import { ArrowDown, ArrowUp, Minus } from "lucide-react";
import { getManager, pickManagedEstate } from "@/lib/manager";
import { currentMonth, EXPORTS, monthlyReport, previousMonth } from "@/lib/reports";
import { formatKes, formatKg } from "@/lib/format";
import { EstatePicker, NoEstate } from "../EstatePicker";
import { PrintButton } from "./PrintButton";

export const dynamic = "force-dynamic";
export const metadata = { title: "Reports · TakaSmart manager" };

const monthName = (m: string) =>
  new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${m}-01T00:00:00Z`));

function Change({ now, before, unit = "" }: { now: number; before: number; unit?: string }) {
  if (!before && !now) return null;
  const diff = now - before;
  const Icon = diff > 0 ? ArrowUp : diff < 0 ? ArrowDown : Minus;
  return (
    <span className="inline-flex items-center gap-0.5 text-xs text-muted">
      <Icon className="size-3" /> {diff > 0 ? "+" : ""}
      {unit === "kg" ? formatKg(diff) : unit === "%" ? `${diff} pts` : diff} vs last month
    </span>
  );
}

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ estate?: string; month?: string }> }) {
  const q = await searchParams;
  const manager = await getManager();
  const estate = pickManagedEstate(manager, q.estate);
  if (!estate) return <NoEstate />;
  const month = q.month && /^\d{4}-\d{2}$/.test(q.month) ? q.month : previousMonth(currentMonth());
  const { current: c, previous: p } = await monthlyReport(estate.id, month);
  const exportUrl = (kind: string, withMonth = true) => `/manage/export/${kind}?estate=${estate.id}${withMonth ? `&month=${month}` : ""}`;

  return (
    <>
      <div className="print:hidden">
        <EstatePicker estates={manager.estates} current={estate.id} base="/manage/reports" />
      </div>
      <div className="flex flex-wrap items-end justify-between gap-3 print:hidden">
        <h1 className="text-2xl font-extrabold">Reports</h1>
        <form method="get" className="flex items-end gap-2">
          <input type="hidden" name="estate" value={estate.id} />
          <label className="text-xs font-semibold">Month<input type="month" name="month" defaultValue={month} className="ml-2 h-9 rounded-lg bg-white px-2 text-sm ring-1 ring-line" /></label>
          <button className="h-9 rounded-lg bg-white px-3 text-xs font-semibold text-brand-700 ring-1 ring-line">Show</button>
          <PrintButton />
        </form>
      </div>

      <article className="mt-5 rounded-2xl bg-white p-6 ring-1 ring-line print:mt-0 print:p-0 print:ring-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-brand-600">Monthly impact report</p>
        <h2 className="mt-1 text-xl font-extrabold">{estate.name} · {monthName(month)}</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <div><p className="text-xs text-muted">Verified compost waste</p><p className="text-2xl font-extrabold">{formatKg(c.verifiedG)}</p><Change now={c.verifiedG} before={p.verifiedG} unit="kg" /></div>
          <div><p className="text-xs text-muted">Households taking part</p><p className="text-2xl font-extrabold">{c.participating} / {c.households}</p><Change now={c.participating} before={p.participating} /></div>
          <div><p className="text-xs text-muted">Contamination rate</p><p className="text-2xl font-extrabold">{c.contaminationPct}%</p><Change now={c.contaminationPct} before={p.contaminationPct} unit="%" /></div>
        </div>
        <dl className="mt-6 grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
          {[
            ["Pickups", `${c.pickups} (${c.flagged} flagged)`],
            ["Estimated compost after processing", `${formatKg(c.compostLowG)} to ${formatKg(c.compostHighG)}`],
            ["Credits paid this month", formatKes(c.creditsPaidCents)],
            ["Rewards approved", String(c.rewardsApproved)],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between border-b border-line py-1.5"><dt className="text-muted">{k}</dt><dd className="font-semibold">{v}</dd></div>
          ))}
        </dl>
        {c.top.length > 0 && (
          <>
            <h3 className="mt-6 text-sm font-bold">Top households by verified kg</h3>
            <ol className="mt-2 grid gap-1 text-sm sm:grid-cols-2">
              {c.top.map((h, i) => (
                <li key={h.unit} className="flex justify-between rounded-lg bg-brand-50 px-3 py-1.5"><span>{i + 1}. {h.unit}</span><span className="font-semibold">{formatKg(h.grams)}</span></li>
              ))}
            </ol>
          </>
        )}
        <p className="mt-6 text-xs text-muted">Compost estimate uses a {Math.round((Number(process.env.COMPOST_YIELD_LOW) || 0.15) * 100)}–{Math.round((Number(process.env.COMPOST_YIELD_HIGH) || 0.35) * 100)}% yield, to be replaced with the plant&apos;s real figures. Sorting rules are an unofficial draft.</p>
      </article>

      <section className="mt-5 rounded-2xl bg-white p-5 ring-1 ring-line print:hidden">
        <h2 className="font-bold">Downloads</h2>
        <p className="text-xs text-muted">CSV files for spreadsheets. Phone numbers are never included.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {EXPORTS.map((k) => (
            <a key={k} href={exportUrl(k, k !== "households")} className="rounded-lg bg-brand-50 px-3 py-2 text-xs font-semibold capitalize text-brand-700">
              {k}{k !== "households" ? ` (${monthName(month)})` : ""}
            </a>
          ))}
          {EXPORTS.filter((k) => k !== "households").map((k) => (
            <a key={`${k}-all`} href={exportUrl(k, false)} className="rounded-lg px-3 py-2 text-xs font-semibold capitalize text-brand-700 ring-1 ring-line">
              All {k}
            </a>
          ))}
        </div>
        <h2 className="mt-5 font-bold">Liner QR stickers</h2>
        <p className="text-xs text-muted">A printable sheet with every household&apos;s QR code. Scanning it opens Ask Taka for that household, and collectors scan it at pickup.</p>
        <Link href={`/manage/qr?estate=${estate.id}`} className="mt-3 inline-block rounded-lg bg-brand-700 px-3 py-2 text-xs font-semibold text-white">Open QR sheet</Link>
      </section>
    </>
  );
}
