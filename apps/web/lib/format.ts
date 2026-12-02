/** Formatting and time helpers. Money is KES cents, weight is grams, times are shown in Nairobi time. */
import type { Pickup, Resident } from "./types";
import { locale, t, type Lang } from "./i18n";

const TZ = "Africa/Nairobi";

export const formatKes = (cents: number) =>
  `KES ${(cents / 100).toLocaleString("en-KE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const formatKg = (grams: number) => `${(grams / 1000).toLocaleString("en-KE", { maximumFractionDigits: 1 })} kg`;

export const formatDate = (
  iso: string,
  opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "long", year: "numeric" },
  lang: Lang = "en",
) => new Intl.DateTimeFormat(locale(lang), { timeZone: TZ, ...opts }).format(new Date(iso));

/** Verified kg = uncontaminated pickups only (open item: confirm with TakaTaka). */
export const verifiedGrams = (list: Pickup[]) =>
  list.filter((p) => !p.contaminated).reduce((s, p) => s + p.weightG, 0);

/** Pickups since the start of the current calendar quarter (Nairobi time). */
export function thisQuarter(list: Pickup[], now = new Date()) {
  const nairobi = new Date(now.toLocaleString("en-US", { timeZone: TZ }));
  const start = new Date(nairobi.getFullYear(), Math.floor(nairobi.getMonth() / 3) * 3, 1);
  return list.filter((p) => new Date(p.collectedAt) >= start);
}

/** Next collection for the resident's estate, computed in Nairobi time. */
export function nextPickup(resident: Pick<Resident, "collectionDay" | "collectionTime">, now = new Date(), lang: Lang = "en") {
  const nairobi = new Date(now.toLocaleString("en-US", { timeZone: TZ }));
  const [h, m] = resident.collectionTime.split(":").map(Number);
  const target = new Date(nairobi);
  target.setHours(h, m, 0, 0);
  let days = (resident.collectionDay - nairobi.getDay() + 7) % 7;
  if (days === 0 && nairobi >= target) days = 7;
  target.setDate(target.getDate() + days);
  const label = days === 0 ? t(lang, "day.today") : days === 1 ? t(lang, "day.tomorrow") : target.toLocaleDateString(locale(lang), { weekday: "long" });
  return {
    daysAway: days,
    label,
    dateText: target.toLocaleDateString(locale(lang), { day: "numeric", month: "short" }),
    time: resident.collectionTime,
  };
}

export function greeting(now = new Date(), lang: Lang = "en") {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "numeric", hour12: false }).format(now));
  return t(lang, hour < 12 ? "home.morning" : hour < 17 ? "home.afternoon" : "home.evening");
}
