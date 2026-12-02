/**
 * Demo data for the resident app until the API is wired to Postgres (Phase 4).
 * Shapes mirror the Prisma models: money in KES cents, weight in grams.
 * Pickups record the green (compost) liner; only verified, uncontaminated kg earn credits.
 */
import type { Stream } from "@takasmart/core";

export interface Pickup {
  id: string;
  collectedAt: string; // ISO, Africa/Nairobi
  stream: Stream;
  weightG: number;
  contaminated: boolean;
  contaminationNote?: string;
  collector: string;
  linerQr: string;
  status: "verified" | "warning";
}

export const resident = {
  firstName: "Wanjiru",
  household: "Unit 12",
  estate: "Demo Estate",
  address: "Unit 12, Demo Estate, Kilimani, Nairobi",
  linerQr: "DEMO-012",
  balanceCents: 42_000,
  lastCreditRun: { period: "Oct 2026", amountCents: 18_500, poolPct: 15 },
  collectionDay: 3, // Wednesday (0 = Sunday)
  collectionTime: "07:00",
  collector: "Otieno M.",
};

export const pickups: Pickup[] = [
  { id: "pk-1125", collectedAt: "2026-11-25T07:12:00+03:00", stream: "green", weightG: 4_300, contaminated: false, collector: "Otieno M.", linerQr: "DEMO-012", status: "verified" },
  { id: "pk-1118", collectedAt: "2026-11-18T07:05:00+03:00", stream: "green", weightG: 3_900, contaminated: false, collector: "Otieno M.", linerQr: "DEMO-012", status: "verified" },
  { id: "pk-1111", collectedAt: "2026-11-11T07:20:00+03:00", stream: "green", weightG: 4_600, contaminated: true, contaminationNote: "A plastic bag was found in the green liner. Plastic bags go in the black liner.", collector: "Otieno M.", linerQr: "DEMO-012", status: "warning" },
  { id: "pk-1104", collectedAt: "2026-11-04T07:09:00+03:00", stream: "green", weightG: 5_100, contaminated: false, collector: "Akinyi W.", linerQr: "DEMO-012", status: "verified" },
  { id: "pk-1028", collectedAt: "2026-10-28T07:15:00+03:00", stream: "green", weightG: 4_800, contaminated: false, collector: "Otieno M.", linerQr: "DEMO-012", status: "verified" },
  { id: "pk-1021", collectedAt: "2026-10-21T07:02:00+03:00", stream: "green", weightG: 3_700, contaminated: false, collector: "Otieno M.", linerQr: "DEMO-012", status: "verified" },
];

export const getPickup = (id: string) => pickups.find((p) => p.id === id);

/** Verified kg = uncontaminated pickups only (open item: confirm with TakaTaka). */
export const verifiedGrams = (list: Pickup[] = pickups) =>
  list.filter((p) => !p.contaminated).reduce((s, p) => s + p.weightG, 0);

export const formatKes = (cents: number) =>
  `KES ${(cents / 100).toLocaleString("en-KE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const formatKg = (grams: number) => `${(grams / 1000).toLocaleString("en-KE", { maximumFractionDigits: 1 })} kg`;

const TZ = "Africa/Nairobi";
export const formatDate = (iso: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" }) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: TZ, ...opts }).format(new Date(iso));

/** Next collection, computed in Nairobi time. */
export function nextPickup(now = new Date()) {
  const nairobi = new Date(now.toLocaleString("en-US", { timeZone: TZ }));
  const [h, m] = resident.collectionTime.split(":").map(Number);
  const target = new Date(nairobi);
  target.setHours(h, m, 0, 0);
  let days = (resident.collectionDay - nairobi.getDay() + 7) % 7;
  if (days === 0 && nairobi >= target) days = 7;
  target.setDate(target.getDate() + days);
  const label = days === 0 ? "Today" : days === 1 ? "Tomorrow" : target.toLocaleDateString("en-GB", { weekday: "long" });
  return {
    daysAway: days,
    label,
    dateText: target.toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
    time: resident.collectionTime,
  };
}

export function greeting(now = new Date()) {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "numeric", hour12: false }).format(now));
  return hour < 12 ? "Good Morning" : hour < 17 ? "Good Afternoon" : "Good Evening";
}
