/**
 * Demo data, used when DATABASE_URL is not set (e.g. a quick hosted preview).
 * It matches what `npm run db:seed` puts in Postgres for Unit 12.
 */
import type { Pickup, Resident } from "./types";

export const demoResident: Resident = {
  firstName: "Wanjiru",
  household: "Unit 12",
  estate: "Demo Estate",
  address: "Unit 12, Demo Estate, Kilimani, Nairobi",
  linerQr: "DEMO-012",
  balanceCents: 42_000,
  lastCreditRun: { period: "Oct 2026", amountCents: 18_500 },
  collectionDay: 3, // Wednesday
  collectionTime: "07:00",
  collector: "Otieno M.",
};

export const demoPickups: Pickup[] = [
  { id: "pk-1125", collectedAt: "2026-11-25T07:12:00+03:00", stream: "green", weightG: 4_300, contaminated: false, collector: "Otieno M.", linerQr: "DEMO-012", status: "verified" },
  { id: "pk-1118", collectedAt: "2026-11-18T07:05:00+03:00", stream: "green", weightG: 3_900, contaminated: false, collector: "Otieno M.", linerQr: "DEMO-012", status: "verified" },
  { id: "pk-1111", collectedAt: "2026-11-11T07:20:00+03:00", stream: "green", weightG: 4_600, contaminated: true, contaminationNote: "A plastic bag was found in the green liner. Plastic bags go in the black liner.", collector: "Otieno M.", linerQr: "DEMO-012", status: "warning" },
  { id: "pk-1104", collectedAt: "2026-11-04T07:09:00+03:00", stream: "green", weightG: 5_100, contaminated: false, collector: "Akinyi W.", linerQr: "DEMO-012", status: "verified" },
  { id: "pk-1028", collectedAt: "2026-10-28T07:15:00+03:00", stream: "green", weightG: 4_800, contaminated: false, collector: "Otieno M.", linerQr: "DEMO-012", status: "verified" },
  { id: "pk-1021", collectedAt: "2026-10-21T07:02:00+03:00", stream: "green", weightG: 3_700, contaminated: false, collector: "Otieno M.", linerQr: "DEMO-012", status: "verified" },
];
