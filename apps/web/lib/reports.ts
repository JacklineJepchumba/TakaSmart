/**
 * Monthly estate impact report (F13) and CSV exports (F17).
 * Months are calendar months in Nairobi time.
 */
import "server-only";
import { getPrisma } from "@takasmart/db";

const YIELD_LOW = Number(process.env.COMPOST_YIELD_LOW) || 0.15;
const YIELD_HIGH = Number(process.env.COMPOST_YIELD_HIGH) || 0.35;

/** "2026-11" → [start, end) instants in Nairobi. */
export function monthRange(month: string) {
  const [y, m] = month.split("-").map(Number);
  const start = new Date(Date.UTC(y, m - 1, 1) - 3 * 3600 * 1000);
  const end = new Date(Date.UTC(y, m, 1) - 3 * 3600 * 1000);
  return { start, end };
}

export function previousMonth(month: string) {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 2, 1));
  return d.toISOString().slice(0, 7);
}

export function currentMonth(now = new Date()) {
  return new Date(now.getTime() + 3 * 3600 * 1000).toISOString().slice(0, 7);
}

async function monthFigures(estateId: string, month: string) {
  const { start, end } = monthRange(month);
  const prisma = getPrisma();
  const [events, households, ledger, rewards] = await Promise.all([
    prisma.collectionEvent.findMany({
      where: { collectedAt: { gte: start, lt: end }, household: { estateId } },
      select: { householdId: true, weightG: true, contaminated: true, household: { select: { unitLabel: true } } },
    }),
    prisma.household.count({ where: { estateId, status: "active" } }),
    prisma.creditLedger.aggregate({
      where: { type: "earn", createdAt: { gte: start, lt: end }, household: { estateId } },
      _sum: { amountCents: true },
    }),
    prisma.redemption.count({ where: { status: { in: ["approved", "fulfilled"] }, decidedAt: { gte: start, lt: end }, user: { household: { estateId } } } }),
  ]);
  const verified = events.filter((e) => !e.contaminated);
  const verifiedG = verified.reduce((s, e) => s + e.weightG, 0);
  const perHousehold = new Map<string, { unit: string; grams: number }>();
  for (const e of verified) {
    const cur = perHousehold.get(e.householdId) ?? { unit: e.household.unitLabel, grams: 0 };
    cur.grams += e.weightG;
    perHousehold.set(e.householdId, cur);
  }
  const participating = new Set(events.map((e) => e.householdId)).size;
  const flagged = events.length - verified.length;
  return {
    month,
    households,
    participating,
    participationPct: households ? Math.round((participating / households) * 100) : 0,
    pickups: events.length,
    flagged,
    contaminationPct: events.length ? Math.round((flagged / events.length) * 100) : 0,
    verifiedG,
    compostLowG: Math.round(verifiedG * YIELD_LOW),
    compostHighG: Math.round(verifiedG * YIELD_HIGH),
    creditsPaidCents: ledger._sum.amountCents ?? 0,
    rewardsApproved: rewards,
    top: [...perHousehold.values()].sort((a, b) => b.grams - a.grams).slice(0, 5),
  };
}

export async function monthlyReport(estateId: string, month: string) {
  const [current, previous] = await Promise.all([monthFigures(estateId, month), monthFigures(estateId, previousMonth(month))]);
  return { current, previous };
}

/* ------------------------------ CSV ------------------------------ */

const cell = (v: unknown) => {
  if (v === null || v === undefined) return "";
  const s = v instanceof Date ? v.toISOString() : String(v);
  // Quote when needed, and stop spreadsheet formula injection (cells starting with = + - @).
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

export function toCsv(header: string[], rows: unknown[][]) {
  return "﻿" + [header, ...rows].map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
}

export const EXPORTS = ["pickups", "ledger", "households", "redemptions"] as const;
export type ExportKind = (typeof EXPORTS)[number];

export async function exportCsv(kind: ExportKind, estateId: string, from?: Date, to?: Date) {
  const prisma = getPrisma();
  const when = from && to ? { gte: from, lt: to } : undefined;
  const kg = (g: number) => (g / 1000).toFixed(2);
  const kes = (c: number) => (c / 100).toFixed(2);

  if (kind === "pickups") {
    const rows = await prisma.collectionEvent.findMany({
      where: { household: { estateId }, ...(when ? { collectedAt: when } : {}) },
      orderBy: { collectedAt: "asc" },
      include: { household: true, liner: true, collector: { select: { name: true } } },
    });
    return toCsv(
      ["collected_at", "unit", "liner", "weight_kg", "contaminated", "note", "collector", "status", "has_photo"],
      rows.map((e) => [e.collectedAt, e.household.unitLabel, e.liner.qrCode, kg(e.weightG), e.contaminated, e.contaminationNote, e.collector.name, e.status, Boolean(e.photoId)]),
    );
  }
  if (kind === "ledger") {
    const rows = await prisma.creditLedger.findMany({
      where: { household: { estateId }, ...(when ? { createdAt: when } : {}) },
      orderBy: { createdAt: "asc" },
      include: { household: true },
    });
    return toCsv(
      ["created_at", "unit", "type", "amount_kes", "balance_after_kes", "reference", "run_id"],
      rows.map((l) => [l.createdAt, l.household.unitLabel, l.type, kes(l.amountCents), kes(l.balanceAfterCents), l.ref, l.runId]),
    );
  }
  if (kind === "redemptions") {
    const rows = await prisma.redemption.findMany({
      where: { user: { household: { estateId } }, ...(when ? { createdAt: when } : {}) },
      orderBy: { createdAt: "asc" },
      include: { reward: true, user: { include: { household: true } } },
    });
    return toCsv(
      ["requested_at", "unit", "reward", "cost_kes", "status", "decided_at"],
      rows.map((r) => [r.createdAt, r.user.household?.unitLabel, r.reward.name, kes(r.reward.costCents), r.status, r.decidedAt]),
    );
  }
  // households: no phone numbers in exports (data minimisation); names only.
  const rows = await prisma.household.findMany({
    where: { estateId },
    include: { liners: { where: { active: true } }, users: { where: { role: "resident", deletedAt: null }, select: { name: true } } },
  });
  rows.sort((a, b) => a.unitLabel.localeCompare(b.unitLabel, "en", { numeric: true }));
  return toCsv(
    ["unit", "status", "liner", "residents", "enrolled_at"],
    rows.map((h) => [h.unitLabel, h.status, h.liners[0]?.qrCode, h.users.map((u) => u.name).join("; "), h.enrolledAt]),
  );
}
