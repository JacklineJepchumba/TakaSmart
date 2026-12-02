import { CircleAlert, CircleCheck } from "lucide-react";
import { getManager, pickManagedEstate } from "@/lib/manager";
import { getSetup } from "@/lib/setup";
import { formatKes } from "@/lib/format";
import { EstatePicker, NoEstate } from "../EstatePicker";
import * as A from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Setup · TakaSmart manager" };

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const input = "h-9 rounded-lg bg-canvas px-2 text-sm ring-1 ring-line";
const btn = "h-9 rounded-lg bg-brand-700 px-3 text-xs font-semibold text-white disabled:bg-line disabled:text-muted";
const link = "text-xs font-semibold text-brand-700 underline disabled:opacity-50";

export default async function SetupPage({ searchParams }: { searchParams: Promise<{ estate?: string; ok?: string; error?: string }> }) {
  const q = await searchParams;
  const manager = await getManager();
  const estate = pickManagedEstate(manager, q.estate);
  if (!estate) return <NoEstate />;
  const { households, collectors, rewards } = await getSetup(estate.id);
  const ro = manager.isDemo;
  const Hidden = () => <input type="hidden" name="estateId" value={estate.id} />;

  return (
    <>
      <EstatePicker estates={manager.estates} current={estate.id} base="/manage/setup" />
      <h1 className="text-2xl font-extrabold">Setup</h1>
      <p className="text-sm text-muted">{estate.name} · schedule, households, people and rewards</p>
      {q.error && <p className="mt-4 flex gap-2 rounded-xl bg-stream-hazardous-soft p-3 text-sm text-stream-hazardous"><CircleAlert className="size-4 shrink-0" />{q.error}</p>}
      {q.ok && <p className="mt-4 flex gap-2 rounded-xl bg-stream-green-soft p-3 text-sm text-stream-green"><CircleCheck className="size-4 shrink-0" />{q.ok}</p>}

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl bg-white p-5 ring-1 ring-line">
          <h2 className="font-bold">Collection schedule</h2>
          <p className="text-xs text-muted">Reminders go out the evening before (about 18:00) and that morning (about 05:00).</p>
          <form action={A.scheduleAction} className="mt-3 flex flex-wrap items-end gap-2">
            <Hidden />
            <select name="day" defaultValue={estate.collectionDay} className={input}>{DAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}</select>
            <input type="time" name="time" defaultValue={estate.collectionTime} className={input} />
            <button disabled={ro} className={btn}>Save</button>
          </form>
        </section>

        <section className="rounded-2xl bg-white p-5 ring-1 ring-line">
          <h2 className="font-bold">Add people</h2>
          <form action={A.addPersonAction} className="mt-3 grid grid-cols-2 gap-2">
            <Hidden />
            <select name="role" className={input}><option value="resident">Resident</option><option value="collector">Collector</option></select>
            <select name="householdId" className={input} defaultValue=""><option value="">Unit (residents)</option>{households.map((h) => <option key={h.id} value={h.id}>{h.unitLabel}</option>)}</select>
            <input name="name" placeholder="Name" required className={input} />
            <input name="phone" placeholder="0712 345 678" required inputMode="tel" className={input} />
            <select name="language" className={input}><option value="en">English</option><option value="sw">Kiswahili</option></select>
            <button disabled={ro} className={btn}>Add</button>
          </form>
          <p className="mt-2 text-xs text-muted">They sign in with this number. Residents accept the privacy notice the first time.</p>
        </section>

        <section className="rounded-2xl bg-white p-5 ring-1 ring-line">
          <h2 className="font-bold">Collectors</h2>
          {collectors.length === 0 ? <p className="mt-2 text-sm text-muted">No collectors yet.</p> : (
            <ul className="mt-2 divide-y divide-line">
              {collectors.map((c) => (
                <li key={c.id} className="flex items-center justify-between py-2 text-sm">
                  <span>{c.name} <span className="text-xs text-muted">{c.phone}</span></span>
                  <form action={A.unassignCollectorAction}><Hidden /><input type="hidden" name="collectorId" value={c.id} /><button disabled={ro} className={link}>Remove from estate</button></form>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl bg-white p-5 ring-1 ring-line">
          <h2 className="font-bold">Rewards</h2>
          <ul className="mt-2 divide-y divide-line">
            {rewards.map((r) => (
              <li key={r.id} className="py-2">
                <form action={A.rewardAction} className="flex flex-wrap items-center gap-2">
                  <Hidden /><input type="hidden" name="id" value={r.id} />
                  <input name="name" defaultValue={r.name} className={`${input} min-w-0 flex-1`} />
                  <input name="cost" defaultValue={(r.costCents / 100).toFixed(0)} className={`${input} w-24`} aria-label="Cost in KES" />
                  <select name="active" defaultValue={r.active ? "1" : "0"} className={input}><option value="1">Offered</option><option value="0">Hidden</option></select>
                  <button disabled={ro} className={btn}>Save</button>
                </form>
              </li>
            ))}
          </ul>
          <form action={A.rewardAction} className="mt-2 flex flex-wrap items-center gap-2">
            <Hidden />
            <input name="name" placeholder="New reward" required className={`${input} min-w-0 flex-1`} />
            <input name="cost" placeholder="KES" required className={`${input} w-24`} />
            <button disabled={ro} className={btn}>Add</button>
          </form>
          <p className="mt-2 text-xs text-muted">Rewards are shared by all estates. Costs are in KES, e.g. {formatKes(30000)}.</p>
        </section>
      </div>

      <section className="mt-4 rounded-2xl bg-white ring-1 ring-line">
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-4">
          <h2 className="font-bold">Households and liners <span className="text-sm font-normal text-muted">({households.length})</span></h2>
          <form action={A.addHouseholdAction} className="flex gap-2"><Hidden /><input name="unit" placeholder="New unit, e.g. Unit 61" required className={input} /><button disabled={ro} className={btn}>Add household</button></form>
        </div>
        <div className="overflow-x-auto">
          <table className="mt-3 w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-line text-xs text-muted"><tr><th className="px-5 py-2">Unit</th><th className="px-3 py-2">Liner</th><th className="px-3 py-2">Residents</th><th className="px-3 py-2">Status</th><th className="px-5 py-2" /></tr></thead>
            <tbody className="divide-y divide-line">
              {households.map((h) => (
                <tr key={h.id} className={h.status !== "active" ? "text-muted" : ""}>
                  <td className="px-5 py-2 font-semibold">{h.unitLabel}</td>
                  <td className="px-3 py-2 font-mono text-xs">{h.liners[0]?.qrCode ?? "–"}</td>
                  <td className="px-3 py-2 text-xs">{h.users.map((u) => `${u.name ?? "Resident"} (${u.phone})`).join(", ") || "–"}</td>
                  <td className="px-3 py-2 text-xs">{h.status === "active" ? "Active" : "Paused"}</td>
                  <td className="px-5 py-2">
                    <div className="flex justify-end gap-3">
                      <form action={A.replaceLinerAction}><Hidden /><input type="hidden" name="householdId" value={h.id} /><button disabled={ro} className={link}>New liner code</button></form>
                      <form action={A.householdStatusAction}><Hidden /><input type="hidden" name="householdId" value={h.id} /><input type="hidden" name="active" value={h.status === "active" ? "0" : "1"} /><button disabled={ro} className={link}>{h.status === "active" ? "Pause" : "Activate"}</button></form>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
