/**
 * Server-side pickup logic for the collector app: today's route, liner lookup,
 * and recording a pickup. Recording is idempotent on clientEventId (docs: retries
 * and offline sync must never create duplicates).
 */
import "server-only";
import { getPrisma } from "@takasmart/db";
import { describeContamination, incidentLevel, normalizeLinerCode, parseWeightKg, type IncidentLevel } from "@takasmart/core";
import { STREAM_NAMES } from "@takasmart/channels";
import { kgText, notifyHousehold } from "./messaging";
import type { Collector } from "./collector";

const TZ_OFFSET = "+03:00"; // Africa/Nairobi has no daylight saving

/** Start and end of "today" in Nairobi, as UTC instants. */
export function nairobiDay(now = new Date()) {
  const ymd = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Nairobi" }).format(now); // YYYY-MM-DD
  const start = new Date(`${ymd}T00:00:00${TZ_OFFSET}`);
  return { ymd, start, end: new Date(start.getTime() + 24 * 60 * 60 * 1000) };
}

export function pickEstate(collector: Collector, estateId?: string) {
  return collector.estates.find((e) => e.id === estateId) ?? collector.estates[0] ?? null;
}

export async function getRoute(collector: Collector, estateId?: string, now = new Date()) {
  const estate = pickEstate(collector, estateId);
  if (!estate) return null;
  const { start, end } = nairobiDay(now);
  const prisma = getPrisma();
  const [households, events] = await Promise.all([
    prisma.household.findMany({
      where: { estateId: estate.id, status: "active" },
      include: { liners: { where: { active: true }, take: 1 } },
    }),
    prisma.collectionEvent.findMany({
      where: { collectedAt: { gte: start, lt: end }, household: { estateId: estate.id } },
      orderBy: { collectedAt: "desc" },
      select: { id: true, householdId: true, weightG: true, contaminated: true, collectedAt: true },
    }),
  ]);
  const byHousehold = new Map<string, (typeof events)[number]>();
  for (const e of events) if (!byHousehold.has(e.householdId)) byHousehold.set(e.householdId, e);

  // "Unit 2" before "Unit 10"
  households.sort((a, b) => a.unitLabel.localeCompare(b.unitLabel, "en", { numeric: true }));
  const stops = households.map((h) => {
    const e = byHousehold.get(h.id);
    return {
      householdId: h.id,
      unitLabel: h.unitLabel,
      linerCode: h.liners[0]?.qrCode ?? null,
      status: !e ? ("todo" as const) : e.contaminated ? ("flagged" as const) : ("done" as const),
      weightG: e?.weightG ?? null,
    };
  });
  return {
    estate,
    stops,
    summary: {
      total: stops.length,
      collected: stops.filter((s) => s.status !== "todo").length,
      flagged: stops.filter((s) => s.status === "flagged").length,
      grams: events.reduce((sum, e) => sum + e.weightG, 0),
    },
  };
}

/** Find a liner by its code, only within the collector's estates. */
export async function findLiner(collector: Collector, rawCode: string) {
  const code = normalizeLinerCode(rawCode);
  if (!code) return { ok: false as const, error: "That doesn't look like a liner code." };
  const liner = await getPrisma().liner.findUnique({
    where: { qrCode: code },
    include: { household: { include: { estate: true } } },
  });
  if (!liner) return { ok: false as const, error: `No liner with code ${code}.` };
  if (!collector.estates.some((e) => e.id === liner.household.estateId)) {
    return { ok: false as const, error: `Liner ${code} belongs to an estate you don't serve.` };
  }
  if (!liner.active) return { ok: false as const, error: `Liner ${code} has been retired. Ask the manager for the new one.` };
  const { start, end } = nairobiDay();
  const today = await getPrisma().collectionEvent.findFirst({
    where: { householdId: liner.householdId, collectedAt: { gte: start, lt: end } },
    orderBy: { collectedAt: "desc" },
    select: { weightG: true, collectedAt: true },
  });
  return { ok: true as const, liner, household: liner.household, estate: liner.household.estate, today };
}

export interface PickupInput {
  linerCode: string;
  weightKg: string;
  contaminated: boolean;
  note?: string;
  clientEventId: string;
  collectedAt?: string; // set by offline sync: when the pickup really happened
  photoId?: string | null;
}

export type PickupResult =
  | { ok: true; eventId: string; duplicate: boolean; unitLabel: string; weightG: number; level: IncidentLevel | null }
  | { ok: false; error: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function recordPickup(collector: Collector, input: PickupInput, now = new Date()): Promise<PickupResult> {
  if (!UUID.test(input.clientEventId)) return { ok: false, error: "Missing pickup id. Reload the page and try again." };
  const prisma = getPrisma();

  // Idempotency: the same pickup sent twice (retry, double tap, offline sync) is saved once.
  const existing = await prisma.collectionEvent.findUnique({
    where: { clientEventId: input.clientEventId },
    include: { household: true, incident: true },
  });
  if (existing) {
    if (existing.collectorId !== collector.id) return { ok: false, error: "This pickup id is already used." };
    return {
      ok: true,
      eventId: existing.id,
      duplicate: true,
      unitLabel: existing.household.unitLabel,
      weightG: existing.weightG,
      level: existing.incident?.level ?? null,
    };
  }

  const weightG = parseWeightKg(input.weightKg);
  if (weightG === null) return { ok: false, error: "Enter a weight between 0.1 and 50 kg." };
  const found = await findLiner(collector, input.linerCode);
  if (!found.ok) return found;

  let collectedAt = now;
  if (input.collectedAt) {
    const t = new Date(input.collectedAt);
    // Accept offline timestamps from the last 7 days, never from the future.
    if (!Number.isNaN(t.getTime()) && t <= now && now.getTime() - t.getTime() < 7 * 24 * 3600 * 1000) collectedAt = t;
  }
  const note = input.contaminated ? (input.note ?? "").trim().slice(0, 300) || null : null;

  let saved: PickupResult;
  try {
    saved = await prisma.$transaction(async (tx) => {
      const event = await tx.collectionEvent.create({
        data: {
          householdId: found.household.id,
          collectorId: collector.id,
          linerId: found.liner.id,
          collectedAt,
          weightG,
          contaminated: input.contaminated,
          contaminationNote: note,
          photoId: input.photoId ?? null,
          clientEventId: input.clientEventId,
          status: input.contaminated ? "warning" : "verified",
        },
      });
      let level: IncidentLevel | null = null;
      if (input.contaminated) {
        const previous = await tx.contaminationIncident.count({ where: { householdId: found.household.id } });
        level = incidentLevel(previous);
        // Messages are simulated for now (packages/channels); messageSentAt stays empty until a real send.
        await tx.contaminationIncident.create({
          data: { householdId: found.household.id, collectionEventId: event.id, level },
        });
      }
      return { ok: true as const, eventId: event.id, duplicate: false, unitLabel: found.household.unitLabel, weightG, level };
    });
  } catch (err) {
    // Two requests with the same clientEventId at the same moment: the unique index wins, return the saved one.
    if ((err as { code?: string }).code === "P2002") return recordPickup(collector, input, now);
    throw err;
  }

  // Tell the household (F6 impact message, F11 contamination ladder). A failed send never undoes the pickup.
  if (saved.ok) {
    try {
      await sendPickupMessages(saved.eventId, found.household.id, found.estate.id, input.contaminated ? note : null, saved.level, collectedAt);
    } catch (err) {
      console.error("[pickups] message failed:", err instanceof Error ? err.message : err);
    }
  }
  return saved;
}

const YIELD_LOW = Number(process.env.COMPOST_YIELD_LOW) || 0.15;
const YIELD_HIGH = Number(process.env.COMPOST_YIELD_HIGH) || 0.35;

async function sendPickupMessages(
  eventId: string,
  householdId: string,
  estateId: string,
  note: string | null,
  level: IncidentLevel | null,
  at: Date,
) {
  const prisma = getPrisma();
  if (level) {
    const key = level === "educate" ? "contamination_first" : "contamination_warning";
    await notifyHousehold(householdId, key, (lang) => {
      const { item, stream } = describeContamination(note, lang);
      return { item, item_cap: item.charAt(0).toUpperCase() + item.slice(1), stream: STREAM_NAMES[stream]?.[lang] ?? stream };
    });
    await prisma.contaminationIncident.update({ where: { collectionEventId: eventId }, data: { messageSentAt: new Date() } });
    return;
  }
  // Verified kg this calendar month (Nairobi), for the household and the estate.
  const monthStart = new Date(`${nairobiDay(at).ymd.slice(0, 7)}-01T00:00:00${TZ_OFFSET}`);
  const verified = { contaminated: false, collectedAt: { gte: monthStart } };
  const [mine, estate] = await Promise.all([
    prisma.collectionEvent.aggregate({ where: { ...verified, householdId }, _sum: { weightG: true } }),
    prisma.collectionEvent.aggregate({ where: { ...verified, household: { estateId } }, _sum: { weightG: true } }),
  ]);
  const estateG = estate._sum.weightG ?? 0;
  await notifyHousehold(householdId, "impact_after_pickup", {
    kg: kgText(mine._sum.weightG ?? 0),
    estate_kg: kgText(estateG),
    low: kgText(estateG * YIELD_LOW),
    high: kgText(estateG * YIELD_HIGH),
  });
}
