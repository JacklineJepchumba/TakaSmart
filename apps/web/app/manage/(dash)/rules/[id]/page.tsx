import Link from "next/link";
import { notFound } from "next/navigation";
import { CircleAlert } from "lucide-react";
import { getPrisma } from "@takasmart/db";
import { getManager } from "@/lib/manager";
import { deleteRuleAction, saveRuleAction } from "../actions";

export const dynamic = "force-dynamic";

export default async function EditRulePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; alias?: string; query?: string }> }) {
  const [{ id }, sp, manager] = await Promise.all([params, searchParams, getManager()]);
  const isNew = id === "new";
  const rule = isNew ? null : /^[0-9a-f-]{36}$/i.test(id) ? await getPrisma().sortItem.findUnique({ where: { id } }) : null;
  if (!isNew && !rule) notFound();
  const alias = sp.alias?.toLowerCase().replace(/[?!.]/g, "").trim();
  const field = "mt-1 w-full rounded-lg bg-canvas px-3 py-2 text-sm ring-1 ring-line focus:outline-none focus:ring-brand-500";

  return (
    <>
      <Link href="/manage/rules" className="text-xs font-semibold text-brand-700">← Sort rules</Link>
      <h1 className="mt-2 text-2xl font-extrabold">{isNew ? "New rule" : `Edit: ${rule!.nameEn}`}</h1>
      {sp.error && <p className="mt-4 flex gap-2 rounded-xl bg-stream-hazardous-soft p-3 text-sm text-stream-hazardous"><CircleAlert className="size-4 shrink-0" />{sp.error}</p>}
      <form action={saveRuleAction} className="mt-5 grid gap-4 rounded-2xl bg-white p-5 ring-1 ring-line sm:grid-cols-2">
        <input type="hidden" name="id" value={rule?.id ?? ""} />
        <input type="hidden" name="queryId" value={sp.query ?? ""} />
        <label className="text-xs font-semibold">Name (English)<input name="nameEn" required maxLength={80} defaultValue={rule?.nameEn ?? alias ?? ""} className={field} /></label>
        <label className="text-xs font-semibold">Name (Swahili)<input name="nameSw" required maxLength={80} defaultValue={rule?.nameSw ?? ""} className={field} /></label>
        <label className="text-xs font-semibold sm:col-span-2">Other names residents use (comma separated)<input name="aliases" defaultValue={rule?.aliases.join(", ") ?? alias ?? ""} className={field} /></label>
        <label className="text-xs font-semibold">Liner
          <select name="stream" required defaultValue={rule?.stream ?? ""} className={field}>
            <option value="" disabled>Choose…</option>
            <option value="green">Green: compost</option>
            <option value="blue">Blue: recyclables</option>
            <option value="black">Black: general waste</option>
            <option value="hazardous">Hazardous: separate drop-off</option>
          </select>
        </label>
        <label className="text-xs font-semibold">Status
          <select name="status" defaultValue={rule?.status ?? "draft"} className={field}>
            <option value="draft">Draft (unofficial)</option>
            <option value="approved">Approved by TakaTaka</option>
          </select>
        </label>
        <label className="text-xs font-semibold">Reason (English)<textarea name="reasonEn" required maxLength={200} rows={2} defaultValue={rule?.reasonEn ?? ""} className={field} /></label>
        <label className="text-xs font-semibold">Reason (Swahili)<textarea name="reasonSw" maxLength={200} rows={2} defaultValue={rule?.reasonSw ?? ""} className={field} /></label>
        <label className="text-xs font-semibold">Tip (English, optional)<input name="tipEn" maxLength={200} defaultValue={rule?.tipEn ?? ""} className={field} /></label>
        <label className="text-xs font-semibold">Tip (Swahili, optional)<input name="tipSw" maxLength={200} defaultValue={rule?.tipSw ?? ""} className={field} /></label>
        <div className="flex gap-2 sm:col-span-2">
          <button disabled={manager.isDemo} className="h-10 rounded-lg bg-brand-700 px-4 text-sm font-semibold text-white disabled:bg-line disabled:text-muted">Save rule</button>
          <Link href="/manage/rules" className="h-10 rounded-lg px-4 text-sm font-semibold leading-10 text-muted">Cancel</Link>
        </div>
      </form>
      {rule && (
        <form action={deleteRuleAction} className="mt-3">
          <input type="hidden" name="id" value={rule.id} />
          <button disabled={manager.isDemo} className="text-xs font-semibold text-stream-hazardous underline disabled:opacity-50">Delete this rule</button>
        </form>
      )}
    </>
  );
}
