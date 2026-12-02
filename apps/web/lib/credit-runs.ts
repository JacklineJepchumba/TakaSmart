/**
 * Credit runs (F16, docs section 5): the manager enters net compost revenue for a period,
 * previews each household's share, then confirms. The ledger is append-only, so a run can
 * only happen once per estate and period, and is always recomputed on the server at confirm.
 */
import "server-only";
import { getPrisma } from "@takasmart/db";
import { computeCredits } from "@takasmart/core";
import { notifyHousehold } from "./messaging";

export const POOL_PCT = Number(process.env.POOL_PCT) || 15;

export interface RunInput {
  estateId: string;
  periodStart: string; // YYYY-MM-DD, Nairobi
  periodEnd: string; // inclusive
  netRevenueKes: string;
}

export interface PreviewRow {
  householdId: string;
  unitLabel: string;
  grams: number;
  amountCents: number;
  payTo: { id: string; name: string } | null; // null: no enrolled resident, share stays in the pool
}

export type Preview =
  | {
      ok: true;
      estateId: string;
      periodStart: string;
      periodEnd: string;
      netRevenueCents: number;
      poolPct: number;
      poolCents: number;
      totalGrams: number;
      paidCents: number;
      carryOverCents: number;
      rows: PreviewRow[];
    }
  | { ok: false; error: string };

const YMD = /^\d{4}-\d{2}-\d{2}$/;

export async function previewRun(input: RunInput): Promise<Preview> {
  if (!YMD.test(input.periodStart) || !YMD.test(input.periodEnd) || input.periodEnd < input.periodStart) {
    return { ok: false, error: "Choose a start date and an end date on or after it." };
  }
  const revenue = Number(String(input.netRevenueKes).replace(/[, ]/g, ""));
  if (!Number.isFinite(revenue) || revenue <= 0 || revenue > 100_000_000) {
    return { ok: false, error: "Enter the net revenue in KES (after costs), more than 0." };
  }
  const netRevenueCents = Math.round(revenue * 100);
  const start = new Date(`${input.periodStart}T00:00:00+03:00`);
  const end = new Date(new Date(`${input.periodEnd}T00:00:00+03:00`).getTime() + 24 * 3600 * 1000);
  const prisma = getPrisma();

  // One run per estate and period: refuse any overlap with an earlier run.
  const overlap = await prisma.creditRun.findFirst({
    where: {
      estateId: input.estateId,
      revenue: { periodStart: { lte: new Date(input.periodEnd) }, periodEnd: { gte: new Date(input.periodStart) } },
    },
    include: { revenue: true },
  });
  if (overlap) {
    const f = (d: Date) => d.toISOString().slice(0, 10);
    return { ok: false, error: `Credits were already paid for ${f(overlap.revenue.periodStart)} to ${f(overlap.revenue.periodEnd)}. Choose a period that doesn't overlap.` };
  }

  const weights = await prisma.collectionEvent.groupBy({
    by: ["householdId"],
    where: { contaminated: false, collectedAt: { gte: start, lt: end }, household: { estateId: input.estateId } },
    _sum: { weightG: true },
  });
  const result = computeCredits(
    netRevenueCents,
    POOL_PCT,
    weights.map((w) => ({ householdId: w.householdId, grams: w._sum.weightG ?? 0 })),
  );
  const households = await prisma.household.findMany({
    where: { id: { in: result.credits.map((c) => c.householdId) } },
    include: { users: { where: { role: "resident", deletedAt: null }, orderBy: { createdAt: "asc" }, take: 1 } },
  });
  const byId = new Map(households.map((h) => [h.id, h]));
  const gramsOf = new Map(weights.map((w) => [w.householdId, w._sum.weightG ?? 0]));

  const rows: PreviewRow[] = result.credits
    .map((c) => {
      const h = byId.get(c.householdId)!;
      const u = h.users[0];
      return {
        householdId: c.householdId,
        unitLabel: h.unitLabel,
        grams: gramsOf.get(c.householdId) ?? 0,
        amountCents: c.amountCents,
        payTo: u ? { id: u.id, name: u.name ?? "Resident" } : null,
      };
    })
    .sort((a, b) => a.unitLabel.localeCompare(b.unitLabel, "en", { numeric: true }));
  const paidCents = rows.filter((r) => r.payTo && r.amountCents > 0).reduce((s, r) => s + r.amountCents, 0);

  return {
    ok: true,
    estateId: input.estateId,
    periodStart: input.periodStart,
    periodEnd: input.periodEnd,
    netRevenueCents,
    poolPct: POOL_PCT,
    poolCents: result.poolCents,
    totalGrams: result.totalGrams,
    paidCents,
    carryOverCents: result.poolCents - paidCents,
    rows,
  };
}

/** Recomputes the preview and writes revenue, run and ledger rows in one transaction. */
export async function confirmRun(input: RunInput, managerId: string, note?: string) {
  const p = await previewRun(input);
  if (!p.ok) return p;
  const prisma = getPrisma();
  const run = await prisma.$transaction(async (tx) => {
    const revenue = await tx.compostRevenue.create({
      data: {
        periodStart: new Date(p.periodStart),
        periodEnd: new Date(p.periodEnd),
        netRevenueCents: p.netRevenueCents,
        poolPct: p.poolPct,
        enteredBy: managerId,
        note: note?.slice(0, 300) || null,
      },
    });
    const run = await tx.creditRun.create({
      data: {
        revenueId: revenue.id,
        estateId: p.estateId,
        poolCents: p.poolCents,
        totalVerifiedG: p.totalGrams,
        carryOverCents: p.carryOverCents,
        status: "completed",
        runAt: new Date(),
      },
    });
    const label = new Date(`${p.periodStart}T12:00:00+03:00`).toLocaleDateString("en-GB", { month: "short", year: "numeric" });
    for (const r of p.rows) {
      if (!r.payTo || r.amountCents <= 0) continue;
      const last = await tx.creditLedger.findFirst({ where: { householdId: r.householdId }, orderBy: { createdAt: "desc" } });
      await tx.creditLedger.create({
        data: {
          userId: r.payTo.id,
          householdId: r.householdId,
          runId: run.id,
          type: "earn",
          amountCents: r.amountCents,
          balanceAfterCents: (last?.balanceAfterCents ?? 0) + r.amountCents,
          ref: `run:${label}`,
        },
      });
    }
    await tx.auditLog.create({
      data: { actor: managerId, action: "credits.run", entity: `credit_run:${run.id}`, after: { ...p, rows: p.rows.length } },
    });
    return run;
  });

  // Tell each household (credit_earned). Messages never undo the run.
  for (const r of p.rows) {
    if (!r.payTo || r.amountCents <= 0) continue;
    const last = await prisma.creditLedger.findFirst({ where: { householdId: r.householdId }, orderBy: { createdAt: "desc" } });
    await notifyHousehold(r.householdId, "credit_earned", {
      amount: (r.amountCents / 100).toFixed(2),
      balance: ((last?.balanceAfterCents ?? 0) / 100).toFixed(2),
    }).catch(() => {});
  }
  return { ok: true as const, runId: run.id };
}

export async function listRuns(estateId: string) {
  const runs = await getPrisma().creditRun.findMany({
    where: { estateId },
    orderBy: { runAt: "desc" },
    include: { revenue: true, _count: { select: { ledger: true } } },
  });
  return runs.map((r) => ({
    id: r.id,
    periodStart: r.revenue.periodStart,
    periodEnd: r.revenue.periodEnd,
    netRevenueCents: r.revenue.netRevenueCents,
    poolPct: r.revenue.poolPct,
    poolCents: r.poolCents,
    totalVerifiedG: r.totalVerifiedG,
    carryOverCents: r.carryOverCents,
    households: r._count.ledger,
    runAt: r.runAt,
  }));
}
