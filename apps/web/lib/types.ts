import type { Stream } from "@takasmart/core";

export interface Pickup {
  id: string;
  collectedAt: string; // ISO timestamp
  stream: Stream;
  weightG: number;
  contaminated: boolean;
  contaminationNote?: string | null;
  collector: string;
  linerQr: string;
  status: "verified" | "warning";
  photoId?: string | null; // only while the photo is kept (30 days)
}

export interface Resident {
  firstName: string;
  household: string;
  estate: string;
  address: string;
  linerQr: string;
  balanceCents: number;
  lastCreditRun: { period: string; amountCents: number } | null;
  collectionDay: number; // 0 = Sunday
  collectionTime: string; // "HH:MM"
  collector: string;
}

/** Everything a resident screen needs, from Postgres or from the demo data. */
export interface ResidentData {
  resident: Resident;
  pickups: Pickup[]; // newest first
  source: "database" | "demo";
  isDemo: boolean; // opened with "Explore the demo"
}
