import Link from "next/link";
import { CircleAlert, CircleCheck, Plus } from "lucide-react";
import { getManager } from "@/lib/manager";
import { listRules, reviewQueue } from "@/lib/rules-admin";
import { StreamIcon } from "@/components/StreamIcon";
import { streamMeta } from "@/lib/streams";
import { resolveQueryAction } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sort rules · TakaSmart manager" };

export default async function RulesPage({ searchParams }: { searchParams: Promise<{ q?: string; error?: string; saved?: string }> }) {
  const sp = await searchParams;
  const manager = await getManager();
  const [rules, queue] = await Promise.all([listRules(sp.q), reviewQueue()]);
  const allRules = sp.q ? await listRules() : rules;
  const d = (x: Date) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Nairobi" }).format(x);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">Sort rules</h1>
          <p className="text-sm text-muted">What Taka and the sort guide tell residents. Shared by all estates; Taka and the guide use changes within 30 seconds.</p>
        </div>
        <Link href="/manage/rules/new" className={`flex items-center gap-1.5 rounded-lg bg-brand-700 px-3 py-2 text-xs font-semibold text-white ${manager.isDemo ? "pointer-events-none opacity-50" : ""}`}>
          <Plus className="size-4" /> New rule
        </Link>
      </div>
      {sp.error && <p className="mt-4 flex gap-2 rounded-xl bg-stream-hazardous-soft p-3 text-sm text-stream-hazardous"><CircleAlert className="size-4 shrink-0" />{sp.error}</p>}
      {sp.saved && <p className="mt-4 flex gap-2 rounded-xl bg-stream-green-soft p-3 text-sm text-stream-green"><CircleCheck className="size-4 shrink-0" />Rule saved. Taka uses it within 30 seconds.</p>}

      <section className="mt-5 rounded-2xl bg-white ring-1 ring-line">
        <h2 className="px-5 pt-4 font-bold">Questions to review <span className="text-sm font-normal text-muted">({queue.length})</span></h2>
        <p className="px-5 text-xs text-muted">Residents asked about these and Taka had no clear rule. Add a rule, attach the question to an existing rule, or dismiss it.</p>
        {queue.length === 0 ? (
          <p className="px-5 pb-5 pt-3 text-sm text-muted">Nothing to review.</p>
        ) : (
          <ul className="mt-2 divide-y divide-line">
            {queue.map((q) => (
              <li key={q.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                <div className="min-w-[200px] flex-1">
                  <p className="text-sm font-semibold">“{q.inputText}”</p>
                  <p className="text-xs text-muted">{d(q.createdAt)}{q.confidence !== null ? ` · best match ${Math.round(q.confidence * 100)}%` : " · no match"}</p>
                </div>
                <form action={resolveQueryAction} className="flex flex-wrap items-center gap-2">
                  <input type="hidden" name="queryId" value={q.id} />
                  <select name="ruleId" defaultValue="" className="h-9 max-w-[220px] rounded-lg bg-canvas px-2 text-xs ring-1 ring-line">
                    <option value="">Dismiss (no rule)</option>
                    {allRules.map((r) => <option key={r.id} value={r.id}>Add to: {r.nameEn} ({r.stream})</option>)}
                  </select>
                  <button disabled={manager.isDemo} className="h-9 rounded-lg px-3 text-xs font-semibold text-brand-700 ring-1 ring-brand-200 disabled:opacity-50">Resolve</button>
                </form>
                <Link href={`/manage/rules/new?alias=${encodeURIComponent(q.inputText)}&query=${q.id}`} className={`h-9 rounded-lg bg-brand-700 px-3 text-xs font-semibold leading-9 text-white ${manager.isDemo ? "pointer-events-none opacity-50" : ""}`}>New rule</Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-5 rounded-2xl bg-white ring-1 ring-line">
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-4">
          <h2 className="font-bold">All rules <span className="text-sm font-normal text-muted">({rules.length})</span></h2>
          <form method="get"><input name="q" defaultValue={sp.q} placeholder="Search" className="h-9 rounded-lg bg-canvas px-3 text-sm ring-1 ring-line" /></form>
        </div>
        <div className="overflow-x-auto">
          <table className="mt-2 w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-line text-xs text-muted"><tr><th className="px-5 py-2">Item</th><th className="px-3 py-2">Liner</th><th className="px-3 py-2">Reason</th><th className="px-3 py-2">Swahili reason</th><th className="px-3 py-2">Status</th><th className="px-5 py-2" /></tr></thead>
            <tbody className="divide-y divide-line">
              {rules.map((r) => (
                <tr key={r.id}>
                  <td className="px-5 py-2.5"><p className="font-semibold">{r.nameEn}</p><p className="text-xs text-muted">{r.nameSw}</p></td>
                  <td className="px-3 py-2.5"><span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${streamMeta[r.stream].soft} ${streamMeta[r.stream].text}`}><StreamIcon stream={r.stream} className="size-3.5" />{streamMeta[r.stream].name}</span></td>
                  <td className="px-3 py-2.5 text-xs">{r.reasonEn}</td>
                  <td className="px-3 py-2.5 text-xs">{r.reasonSw ?? <span className="text-accent-600">Missing</span>}</td>
                  <td className="px-3 py-2.5 text-xs">{r.status === "approved" ? "Approved" : "Draft"}</td>
                  <td className="px-5 py-2.5 text-right"><Link href={`/manage/rules/${r.id}`} className="text-xs font-semibold text-brand-700 underline">Edit</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
