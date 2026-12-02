/**
 * Estate manager data (F12). API rule: managers see only their own estate(s); an admin sees all.
 * Demo managers can look at everything but can't change anything (credits are append-only,
 * so a demo visitor must never be able to run payouts on the shared database).
 */
import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { getPrisma } from "@takasmart/db";
import { requireManagerSession } from "./session";

export const getManager = cache(async () => {
  const session = await requireManagerSession();
  const prisma = getPrisma();
  const user = await prisma.user.findUnique({ where: { id: session.sub } });
  if (!user || (user.role !== "manager" && user.role !== "admin") || user.deletedAt) redirect("/signout");
  const estates = await prisma.estate.findMany({
    where: user.role === "admin" ? {} : { managerUserId: user.id },
    orderBy: { name: "asc" },
  });
  return { id: user.id, name: user.name ?? "Manager", isDemo: session.demo, isAdmin: user.role === "admin", estates };
});

export type Manager = Awaited<ReturnType<typeof getManager>>;

/** The estate being viewed (?estate=), limited to the manager's own. */
export function pickManagedEstate(manager: Manager, estateId?: string) {
  return manager.estates.find((e) => e.id === estateId) ?? manager.estates[0] ?? null;
}

/** Throws for demo managers; call at the start of every write. */
export function assertCanWrite(manager: Manager) {
  if (manager.isDemo) throw new Error("The manager demo is view-only.");
}

const DAY = 24 * 3600 * 1000;
const WINDOW_DAYS = 28;

/** Monday 00:00 Nairobi of the week containing `at`, as a UTC instant. */
function weekStart(at: Date) {
  const nairobi = new Date(at.getTime() + 3 * 3600 * 1000);
  const dow = (nairobi.getUTCDay() + 6) % 7; // Monday = 0
  const monday = Date.UTC(nairobi.getUTCFullYear(), nairobi.getUTCMonth(), nairobi.getUTCDate() - dow);
  return new Date(monday - 3 * 3600 * 1000);
}

export async function getEstateStats(estateId: string, now = new Date(), weeks = 8) {
  const prisma = getPrisma();
  const since = new Date(now.getTime() - WINDOW_DAYS * DAY);
  const chartStart = weekStart(new Date(now.getTime() - (weeks - 1) * 7 * DAY));

  const [households, recent, chartEvents, pendingRedemptions, toReview] = await Promise.all([
    prisma.household.count({ where: { estateId, status: "active" } }),
    prisma.collectionEvent.findMany({
      where: { collectedAt: { gte: since }, household: { estateId } },
      select: { householdId: true, weightG: true, contaminated: true },
    }),
    prisma.collectionEvent.findMany({
      where: { collectedAt: { gte: chartStart }, contaminated: false, household: { estateId } },
      select: { collectedAt: true, weightG: true },
    }),
    prisma.redemption.count({ where: { status: "requested", user: { household: { estateId } } } }),
    prisma.sortQuery.count({ where: { needsReview: true } }),
  ]);

  const participating = new Set(recent.map((e) => e.householdId)).size;
  const flagged = recent.filter((e) => e.contaminated).length;
  const verifiedG = recent.filter((e) => !e.contaminated).reduce((s, e) => s + e.weightG, 0);

  const byWeek = Array.from({ length: weeks }, (_, i) => {
    const start = new Date(chartStart.getTime() + i * 7 * DAY);
    return { start, grams: 0 };
  });
  for (const e of chartEvents) {
    const i = Math.floor((e.collectedAt.getTime() - chartStart.getTime()) / (7 * DAY));
    if (byWeek[i]) byWeek[i].grams += e.weightG;
  }

  return {
    windowDays: WINDOW_DAYS,
    households,
    participating,
    participationPct: households ? Math.round((participating / households) * 100) : 0,
    pickups: recent.length,
    flagged,
    contaminationPct: recent.length ? Math.round((flagged / recent.length) * 100) : 0,
    verifiedG,
    byWeek,
    pendingRedemptions,
    toReview,
  };
}

/** Every household with its residents, liner and the last 4 weeks (F12: kg per household). */
export async function getHouseholdRows(estateId: string, now = new Date()) {
  const prisma = getPrisma();
  const since = new Date(now.getTime() - WINDOW_DAYS * DAY);
  const rows = await prisma.household.findMany({
    where: { estateId },
    include: {
      users: { where: { role: "resident", deletedAt: null }, select: { name: true, phone: true } },
      liners: { where: { active: true }, select: { qrCode: true } },
      events: { orderBy: { collectedAt: "desc" }, take: 1, select: { collectedAt: true } },
    },
  });
  const recent = await prisma.collectionEvent.groupBy({
    by: ["householdId", "contaminated"],
    where: { collectedAt: { gte: since }, household: { estateId } },
    _sum: { weightG: true },
    _count: true,
  });
  const balances = await prisma.$queryRaw<{ household_id: string; balance: number }[]>`
    SELECT DISTINCT ON (household_id) household_id, balance_after_cents AS balance
    FROM credit_ledger
    WHERE household_id IN (SELECT id FROM households WHERE estate_id = ${estateId}::uuid)
    ORDER BY household_id, created_at DESC`;
  const balanceOf = new Map(balances.map((b) => [b.household_id, Number(b.balance)]));

  rows.sort((a, b) => a.unitLabel.localeCompare(b.unitLabel, "en", { numeric: true }));
  return rows.map((h) => {
    const mine = recent.filter((r) => r.householdId === h.id);
    const verifiedG = mine.filter((r) => !r.contaminated).reduce((s, r) => s + (r._sum.weightG ?? 0), 0);
    const flags = mine.filter((r) => r.contaminated).reduce((s, r) => s + r._count, 0);
    return {
      id: h.id,
      unitLabel: h.unitLabel,
      status: h.status,
      residents: h.users.map((u) => u.name ?? "Resident"),
      phones: h.users.map((u) => u.phone).filter(Boolean) as string[],
      linerCode: h.liners[0]?.qrCode ?? null,
      lastPickup: h.events[0]?.collectedAt ?? null,
      verifiedG,
      flags,
      balanceCents: balanceOf.get(h.id) ?? 0,
    };
  });
}

/** Records a manager write in audit_log (docs: every admin write is recorded). */
export async function audit(actor: string, action: string, entity: string, after?: unknown, before?: unknown) {
  await getPrisma().auditLog.create({
    data: {
      actor,
      action,
      entity,
      after: after === undefined ? undefined : JSON.parse(JSON.stringify(after)),
      before: before === undefined ? undefined : JSON.parse(JSON.stringify(before)),
    },
  });
}
