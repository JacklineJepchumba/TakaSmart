/**
 * Reward requests (F16: approve redemptions). Approving writes one "redeem" ledger row, so the
 * balance drops exactly once; rejecting leaves credits untouched. Both send the resident a message.
 */
import "server-only";
import { getPrisma } from "@takasmart/db";
import { notifyUser } from "./messaging";

export async function listRedemptions(estateId: string) {
  const rows = await getPrisma().redemption.findMany({
    where: { user: { household: { estateId } } },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: { reward: true, user: { select: { name: true, householdId: true, household: { select: { unitLabel: true } } } } },
  });
  const householdIds = [...new Set(rows.map((r) => r.user.householdId).filter(Boolean) as string[])];
  const balances = await Promise.all(
    householdIds.map(async (id) => {
      const last = await getPrisma().creditLedger.findFirst({ where: { householdId: id }, orderBy: { createdAt: "desc" } });
      return [id, last?.balanceAfterCents ?? 0] as const;
    }),
  );
  const balanceOf = new Map(balances);
  return rows.map((r) => ({
    id: r.id,
    status: r.status,
    reward: r.reward.name,
    costCents: r.reward.costCents,
    resident: r.user.name ?? "Former resident",
    unitLabel: r.user.household?.unitLabel ?? "–",
    balanceCents: r.user.householdId ? (balanceOf.get(r.user.householdId) ?? 0) : 0,
    createdAt: r.createdAt,
    decidedAt: r.decidedAt,
  }));
}

export type DecideResult = { ok: true } | { ok: false; error: string };

export async function decideRedemption(
  id: string,
  decision: "approve" | "reject" | "deliver",
  managerId: string,
  estateIds: string[],
): Promise<DecideResult> {
  const prisma = getPrisma();
  const result = await prisma.$transaction(async (tx): Promise<DecideResult & { notify?: { userId: string; key: "redemption_approved" | "redemption_rejected"; reward: string } }> => {
    const r = await tx.redemption.findUnique({ where: { id }, include: { reward: true, user: { include: { household: true } } } });
    if (!r || !r.user.household || !estateIds.includes(r.user.household.estateId)) return { ok: false, error: "Request not found." };

    if (decision === "deliver") {
      if (r.status !== "approved") return { ok: false, error: "Only approved requests can be marked delivered." };
      await tx.redemption.update({ where: { id }, data: { status: "fulfilled" } });
      await tx.auditLog.create({ data: { actor: managerId, action: "redemption.fulfil", entity: `redemption:${id}` } });
      return { ok: true };
    }
    if (r.status !== "requested") return { ok: false, error: "This request was already decided." };

    if (decision === "reject") {
      await tx.redemption.update({ where: { id }, data: { status: "rejected", decidedBy: managerId, decidedAt: new Date() } });
      await tx.auditLog.create({ data: { actor: managerId, action: "redemption.reject", entity: `redemption:${id}` } });
      return { ok: true, notify: { userId: r.userId, key: "redemption_rejected", reward: r.reward.name } };
    }

    const last = await tx.creditLedger.findFirst({ where: { householdId: r.user.householdId! }, orderBy: { createdAt: "desc" } });
    const balance = last?.balanceAfterCents ?? 0;
    if (balance < r.reward.costCents) return { ok: false, error: "The household doesn't have enough credits any more." };
    await tx.creditLedger.create({
      data: {
        userId: r.userId,
        householdId: r.user.householdId!,
        type: "redeem",
        amountCents: -r.reward.costCents,
        balanceAfterCents: balance - r.reward.costCents,
        ref: r.reward.name,
      },
    });
    await tx.redemption.update({ where: { id }, data: { status: "approved", decidedBy: managerId, decidedAt: new Date() } });
    await tx.auditLog.create({
      data: { actor: managerId, action: "redemption.approve", entity: `redemption:${id}`, after: { costCents: r.reward.costCents } },
    });
    return { ok: true, notify: { userId: r.userId, key: "redemption_approved", reward: r.reward.name } };
  });
  if (result.ok && result.notify) {
    await notifyUser(result.notify.userId, result.notify.key, { reward: result.notify.reward }).catch(() => {});
  }
  return result.ok ? { ok: true } : result;
}
