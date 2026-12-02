import { getSession } from "@/lib/session";
import { getManager, pickManagedEstate } from "@/lib/manager";
import { EXPORTS, exportCsv, monthRange, type ExportKind } from "@/lib/reports";
import { getPrisma } from "@takasmart/db";

/** CSV downloads (F17): /manage/export/pickups?estate=…&month=2026-11 (month optional). */
export async function GET(req: Request, { params }: { params: Promise<{ kind: string }> }) {
  const { kind } = await params;
  const session = await getSession();
  if (!session || session.role !== "manager") return new Response("Not found", { status: 404 });
  if (!EXPORTS.includes(kind as ExportKind)) return new Response("Not found", { status: 404 });
  const manager = await getManager();
  const url = new URL(req.url);
  const estate = pickManagedEstate(manager, url.searchParams.get("estate") ?? undefined);
  if (!estate) return new Response("No estate", { status: 404 });
  const month = url.searchParams.get("month");
  const range = month && /^\d{4}-\d{2}$/.test(month) ? monthRange(month) : null;
  const csv = await exportCsv(kind as ExportKind, estate.id, range?.start, range?.end);
  await getPrisma().auditLog.create({ data: { actor: manager.id, action: "export.csv", entity: `${kind}:${estate.id}${month ? `:${month}` : ""}` } });
  const name = `takasmart-${estate.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${kind}${month ? `-${month}` : ""}.csv`;
  return new Response(csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${name}"`, "Cache-Control": "no-store" },
  });
}
