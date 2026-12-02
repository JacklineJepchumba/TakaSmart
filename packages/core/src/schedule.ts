/**
 * Collection reminder timing (docs section 8, "Reminder schedule"): for an estate collecting on
 * Wednesday at 07:00, the evening reminder goes out Tuesday evening and the morning reminder
 * Wednesday early morning. All dates are in Africa/Nairobi (UTC+3, no daylight saving).
 */
export type ReminderSlot = "evening" | "morning";

const NAIROBI = "Africa/Nairobi";

/** YYYY-MM-DD and weekday (0 = Sunday) of an instant, in Nairobi. */
export function nairobiDate(at: Date): { ymd: string; weekday: number } {
  const ymd = new Intl.DateTimeFormat("en-CA", { timeZone: NAIROBI }).format(at);
  const weekday = new Date(`${ymd}T12:00:00+03:00`).getUTCDay();
  return { ymd, weekday };
}

export function addDays(ymd: string, days: number): string {
  const d = new Date(`${ymd}T12:00:00+03:00`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * The collection this run should remind about, or null if none:
 * the evening run reminds about tomorrow's collection, the morning run about today's.
 */
export function collectionToRemind(slot: ReminderSlot, now: Date, collectionDay: number): string | null {
  const today = nairobiDate(now);
  const target = slot === "evening" ? addDays(today.ymd, 1) : today.ymd;
  const weekday = slot === "evening" ? (today.weekday + 1) % 7 : today.weekday;
  return weekday === collectionDay ? target : null;
}

/** The exact instant of a collection ("2026-12-09" + "07:00" → Date). */
export function collectionInstant(ymd: string, time: string): Date {
  return new Date(`${ymd}T${time.padStart(5, "0")}:00+03:00`);
}

export const NUDGE_AFTER_DAYS = 14;
