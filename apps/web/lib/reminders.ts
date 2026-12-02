/**
 * Collection reminders (F4) and the two-week nudge (F5).
 * Each reminder is a row in `reminders`, unique per household + type + time, so a job that
 * runs twice (or is retried) never sends the same reminder twice.
 */
import "server-only";
import { getPrisma } from "@takasmart/db";
import { collectionInstant, collectionToRemind, nairobiDate, NUDGE_AFTER_DAYS, type ReminderSlot } from "@takasmart/core";
import { getChannel } from "@takasmart/channels";
import { notifyHousehold } from "./messaging";

/** Creates the reminder row; false if this exact reminder already exists. */
async function claim(householdId: string, type: string, scheduledFor: Date) {
  try {
    const row = await getPrisma().reminder.create({
      data: { householdId, type, scheduledFor, channel: getChannel().name, status: "pending" },
    });
    return row.id;
  } catch (err) {
    if ((err as { code?: string }).code === "P2002") return null;
    throw err;
  }
}

async function finish(id: string, results: string[]) {
  const status = results.some((r) => r === "sent" || r === "simulated") ? "sent" : results.length ? results[0] : "skipped";
  await getPrisma().reminder.update({ where: { id }, data: { status, sentAt: new Date() } });
}

export async function sendCollectionReminders(slot: ReminderSlot, now = new Date()) {
  const prisma = getPrisma();
  const estates = await prisma.estate.findMany();
  let sent = 0;
  for (const estate of estates) {
    const day = collectionToRemind(slot, now, estate.collectionDay);
    if (!day) continue;
    const at = collectionInstant(day, estate.collectionTime);
    const households = await prisma.household.findMany({ where: { estateId: estate.id, status: "active" }, select: { id: true } });
    for (const h of households) {
      const type = slot === "evening" ? "reminder_evening" : "reminder_morning";
      const id = await claim(h.id, type, at);
      if (!id) continue;
      await finish(id, await notifyHousehold(h.id, type, { time: estate.collectionTime }));
      sent++;
    }
  }
  return sent;
}

/** Households that have had no verified organics for two weeks get one friendly nudge per fortnight. */
export async function sendInactivityNudges(now = new Date()) {
  const prisma = getPrisma();
  const cutoff = new Date(now.getTime() - NUDGE_AFTER_DAYS * 24 * 3600 * 1000);
  const quiet = await prisma.household.findMany({
    where: {
      status: "active",
      enrolledAt: { lte: cutoff },
      users: { some: { role: "resident", deletedAt: null } },
      events: { none: { collectedAt: { gte: cutoff }, contaminated: false } },
      reminders: { none: { type: "nudge_inactive", scheduledFor: { gte: cutoff } } },
    },
    select: { id: true },
  });
  const today = nairobiDate(now).ymd;
  let sent = 0;
  for (const h of quiet) {
    const id = await claim(h.id, "nudge_inactive", collectionInstant(today, "18:00"));
    if (!id) continue;
    await finish(id, await notifyHousehold(h.id, "nudge_inactive"));
    sent++;
  }
  return sent;
}


