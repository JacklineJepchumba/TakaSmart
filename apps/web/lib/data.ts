/**
 * Data layer for resident screens.
 * - DATABASE_URL set: reads Postgres through Prisma (packages/db).
 * - Not set: falls back to the demo data, so a preview deploy still works.
 *
 * The current resident comes from the signed session cookie: a signed-in resident, or the
 * demo resident (DEMO_RESIDENT_PHONE, default the seeded Wanjiru) after "Explore the demo".
 */
import "server-only";
import { cache } from "react";
import { getPrisma, hasDatabase } from "@takasmart/db";
import { demoPickups, demoResident } from "./demo-data";
import { requireSession } from "./session";
import { needsConsent } from "./account";
import { redirect } from "next/navigation";
import type { Pickup, ResidentData } from "./types";

export const getResidentData = cache(async (): Promise<ResidentData> => {
  const session = await requireSession();
  if (session.role !== "resident") redirect(session.role === "collector" ? "/collect" : "/manage");
  if (!hasDatabase() || !session.sub) {
    return { resident: demoResident, pickups: demoPickups, source: "demo", isDemo: true };
  }

  const prisma = getPrisma();
  const user = await prisma.user.findUnique({
    where: { id: session.sub },
    include: { household: { include: { estate: true, liners: { where: { active: true }, take: 1 } } } },
  });
  if (!user?.household || user.role !== "resident" || user.deletedAt) {
    // Stale session (user removed, moved or deleted): clear it and start over.
    redirect("/signout");
  }
  // Real residents accept the privacy notice once before using the app.
  if (!session.demo && (await needsConsent(user.id))) redirect("/welcome");
  const household = user.household;
  const estate = household.estate;

  const [events, lastEntry, lastEarn] = await Promise.all([
    prisma.collectionEvent.findMany({
      where: { householdId: household.id },
      orderBy: { collectedAt: "desc" },
      take: 50,
      include: { liner: true, photo: { select: { id: true, expiresAt: true } } },
    }),
    prisma.creditLedger.findFirst({ where: { householdId: household.id }, orderBy: { createdAt: "desc" } }),
    prisma.creditLedger.findFirst({
      where: { householdId: household.id, type: "earn" },
      orderBy: { createdAt: "desc" },
      include: { run: { include: { revenue: true } } },
    }),
  ]);

  // Collector names in one query (collection_events.collector_id has no FK relation yet).
  const collectorIds = [...new Set(events.map((e) => e.collectorId))];
  const collectors = await prisma.user.findMany({ where: { id: { in: collectorIds } }, select: { id: true, name: true } });
  const nameOf = new Map(collectors.map((c) => [c.id, c.name ?? "Collector"]));

  const pickups: Pickup[] = events.map((e) => ({
    id: e.id,
    collectedAt: e.collectedAt.toISOString(),
    stream: "green", // pickups weigh the green (compost) liner
    weightG: e.weightG,
    contaminated: e.contaminated,
    contaminationNote: e.contaminationNote,
    collector: nameOf.get(e.collectorId) ?? "Collector",
    linerQr: e.liner.qrCode,
    status: e.contaminated ? "warning" : "verified",
    photoId: e.photo && e.photo.expiresAt > new Date() ? e.photo.id : null,
  }));

  const periodStart = lastEarn?.run?.revenue.periodStart;
  return {
    source: "database",
    isDemo: session.demo,
    pickups,
    resident: {
      firstName: user.name?.split(" ")[0] ?? "there",
      household: household.unitLabel,
      estate: estate.name,
      address: [household.unitLabel, estate.name, estate.address].filter(Boolean).join(", "),
      linerQr: household.liners[0]?.qrCode ?? "",
      balanceCents: lastEntry?.balanceAfterCents ?? 0,
      lastCreditRun:
        lastEarn && periodStart
          ? {
              period: periodStart.toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "Africa/Nairobi" }),
              amountCents: lastEarn.amountCents,
            }
          : null,
      collectionDay: estate.collectionDay,
      collectionTime: estate.collectionTime,
      collector: pickups[0]?.collector ?? "your collector",
    },
  };
});

export async function getPickupById(id: string) {
  const { pickups } = await getResidentData();
  return pickups.find((p) => p.id === id) ?? null;
}

/** The signed-in resident's messages (reminders, impact, tips), newest first. Empty in the no-database demo. */
export async function getMyMessages(limit = 50) {
  const session = await requireSession();
  if (session.role !== "resident" || !session.sub || !hasDatabase()) return [];
  return getPrisma().message.findMany({
    where: { userId: session.sub, direction: "out", templateKey: { not: "otp" } },
    orderBy: { createdAt: "desc" },
    take: limit,
    select: { id: true, templateKey: true, body: true, status: true, channel: true, createdAt: true },
  });
}
