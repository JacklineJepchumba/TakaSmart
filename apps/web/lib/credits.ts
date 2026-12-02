/**
 * Resident credits: balance, ledger and reward requests (F7).
 * The balance only drops when the manager approves a request (docs: "the balance drops once").
 * Pending requests are reserved, so a resident can't ask for more than they have.
 */
import "server-only";
import { getPrisma, hasDatabase } from "@takasmart/db";
import { requireSession } from "./session";

export interface LedgerRow {
  id: string;
  type: "earn" | "redeem" | "adjust";
  amountCents: number;
  balanceAfterCents: number;
  createdAt: Date;
  label: string;
}

const DEMO_LEDGER: LedgerRow[] = [
  { id: "d2", type: "earn", amountCents: 18_500, balanceAfterCents: 42_000, createdAt: new Date("2026-10-31T18:00:00+03:00"), label: "Oct 2026" },
  { id: "d1", type: "earn", amountCents: 23_500, balanceAfterCents: 23_500, createdAt: new Date("2026-09-30T18:00:00+03:00"), label: "Sep 2026" },
];
const DEMO_REWARDS = [
  { id: "r1", name: "5 kg compost bag", costCents: 30_000 },
  { id: "r2", name: "Seedling tray (6 seedlings)", costCents: 20_000 },
  { id: "r3", name: "KES 100 off your collection invoice", costCents: 10_000 },
];

export async function getCreditsView() {
  const session = await requireSession();
  if (!hasDatabase() || !session.sub) {
    return { canRequest: false, balanceCents: 42_000, reservedCents: 0, ledger: DEMO_LEDGER, rewards: DEMO_REWARDS, requests: [] };
  }
  const prisma = getPrisma();
  const user = await prisma.user.findUniqueOrThrow({ where: { id: session.sub }, select: { id: true, householdId: true } });
  const [ledger, rewards, requests] = await Promise.all([
    prisma.creditLedger.findMany({
      where: { householdId: user.householdId! },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: { run: { include: { revenue: true } } },
    }),
    prisma.reward.findMany({ where: { active: true }, orderBy: { costCents: "asc" } }),
    prisma.redemption.findMany({
      where: { user: { householdId: user.householdId } },
      orderBy: { createdAt: "desc" },
      take: 20,
      include: { reward: true },
    }),
  ]);
  const balanceCents = ledger[0]?.balanceAfterCents ?? 0;
  const reservedCents = requests.filter((r) => r.status === "requested").reduce((s, r) => s + r.reward.costCents, 0);
  return {
    canRequest: true,
    balanceCents,
    reservedCents,
    rewards: rewards.map((r) => ({ id: r.id, name: r.name, costCents: r.costCents })),
    requests: requests.map((r) => ({ id: r.id, name: r.reward.name, costCents: r.reward.costCents, status: r.status, createdAt: r.createdAt })),
    ledger: ledger.map(
      (l): LedgerRow => ({
        id: l.id,
        type: l.type,
        amountCents: l.amountCents,
        balanceAfterCents: l.balanceAfterCents,
        createdAt: l.createdAt,
        label: l.run
          ? l.run.revenue.periodStart.toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "Africa/Nairobi" })
          : (l.ref ?? ""),
      }),
    ),
  };
}

export type RequestResult = { ok: true } | { ok: false; error: string };

export async function requestReward(rewardId: string): Promise<RequestResult> {
  const session = await requireSession();
  if (session.role !== "resident" || !session.sub || !hasDatabase()) return { ok: false, error: "Rewards need a real account." };
  const prisma = getPrisma();
  return prisma.$transaction(async (tx) => {
    const user = await tx.user.findUniqueOrThrow({ where: { id: session.sub! }, select: { id: true, householdId: true } });
    const reward = await tx.reward.findFirst({ where: { id: rewardId, active: true } });
    if (!reward) return { ok: false as const, error: "That reward isn't available any more." };
    const last = await tx.creditLedger.findFirst({ where: { householdId: user.householdId! }, orderBy: { createdAt: "desc" } });
    const pending = await tx.redemption.findMany({
      where: { status: "requested", user: { householdId: user.householdId } },
      include: { reward: true },
    });
    const available = (last?.balanceAfterCents ?? 0) - pending.reduce((s, r) => s + r.reward.costCents, 0);
    if (reward.costCents > available) return { ok: false as const, error: "Not enough credits for this reward yet." };
    await tx.redemption.create({ data: { userId: user.id, rewardId: reward.id } });
    return { ok: true as const };
  });
}
