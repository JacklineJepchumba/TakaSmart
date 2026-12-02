import { CircleAlert } from "lucide-react";
import { getManager, pickManagedEstate } from "@/lib/manager";
import { listRedemptions } from "@/lib/redemptions";
import { formatKes } from "@/lib/format";
import { EstatePicker, NoEstate } from "../EstatePicker";
import { decideRedemptionAction } from "../actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Rewards · TakaSmart manager" };

const STATUS: Record<string, { label: string; cls: string }> = {
  requested: { label: "Waiting", cls: "bg-accent-100 text-accent-600" },
  approved: { label: "Approved · to deliver", cls: "bg-stream-green-soft text-stream-green" },
  fulfilled: { label: "Delivered", cls: "bg-brand-100 text-brand-700" },
  rejected: { label: "Rejected", cls: "bg-stream-black-soft text-muted" },
};

export default async function RedemptionsPage({ searchParams }: { searchParams: Promise<{ estate?: string; error?: string }> }) {
  const q = await searchParams;
  const manager = await getManager();
  const estate = pickManagedEstate(manager, q.estate);
  if (!estate) return <NoEstate />;
  const rows = await listRedemptions(estate.id);
  const waiting = rows.filter((r) => r.status === "requested");
  const others = rows.filter((r) => r.status !== "requested");
  const d = (x: Date) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Nairobi" }).format(x);

  const Row = ({ r }: { r: (typeof rows)[number] }) => (
    <tr>
      <td className="px-4 py-2.5"><p className="font-semibold">{r.reward}</p><p className="text-xs text-muted">{formatKes(r.costCents)}</p></td>
      <td className="px-4 py-2.5"><p>{r.resident}</p><p className="text-xs text-muted">{r.unitLabel} · balance {formatKes(r.balanceCents)}</p></td>
      <td className="px-4 py-2.5 text-xs text-muted">{d(r.createdAt)}</td>
      <td className="px-4 py-2.5"><span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${STATUS[r.status].cls}`}>{STATUS[r.status].label}</span></td>
      <td className="px-4 py-2.5">
        {(r.status === "requested" || r.status === "approved") && (
          <form action={decideRedemptionAction} className="flex justify-end gap-2">
            <input type="hidden" name="id" value={r.id} />
            {r.status === "requested" ? (
              <>
                <button name="decision" value="reject" disabled={manager.isDemo} className="h-9 rounded-lg px-3 text-xs font-semibold text-muted ring-1 ring-line disabled:opacity-50">Reject</button>
                <button name="decision" value="approve" disabled={manager.isDemo || r.balanceCents < r.costCents} className="h-9 rounded-lg bg-brand-700 px-3 text-xs font-semibold text-white disabled:bg-line disabled:text-muted">Approve</button>
              </>
            ) : (
              <button name="decision" value="deliver" disabled={manager.isDemo} className="h-9 rounded-lg px-3 text-xs font-semibold text-brand-700 ring-1 ring-brand-200 disabled:opacity-50">Mark delivered</button>
            )}
          </form>
        )}
      </td>
    </tr>
  );

  return (
    <>
      <EstatePicker estates={manager.estates} current={estate.id} base="/manage/redemptions" />
      <h1 className="text-2xl font-extrabold">Reward requests</h1>
      <p className="text-sm text-muted">Approving takes the reward&apos;s cost from the household&apos;s credits once and tells the resident.</p>
      {q.error && <p className="mt-4 flex gap-2 rounded-xl bg-stream-hazardous-soft p-3 text-sm text-stream-hazardous"><CircleAlert className="size-4 shrink-0" />{q.error}</p>}
      {[["Waiting for a decision", waiting], ["Decided", others]].map(([title, list]) => (
        <section key={title as string} className="mt-5 overflow-x-auto rounded-2xl bg-white ring-1 ring-line">
          <h2 className="px-4 pt-4 font-bold">{title as string} <span className="text-sm font-normal text-muted">({(list as typeof rows).length})</span></h2>
          {(list as typeof rows).length === 0 ? (
            <p className="px-4 pb-4 pt-1 text-sm text-muted">Nothing here.</p>
          ) : (
            <table className="mt-2 w-full min-w-[720px] text-left text-sm">
              <tbody className="divide-y divide-line">{(list as typeof rows).map((r) => <Row key={r.id} r={r} />)}</tbody>
            </table>
          )}
        </section>
      ))}
    </>
  );
}
