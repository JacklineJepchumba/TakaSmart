import { describe, it, expect } from "vitest";
import { addDays, collectionInstant, collectionToRemind, nairobiDate } from "./schedule";

// 2026-12-08 is a Tuesday, 2026-12-09 a Wednesday (collection day 3).
const tuesdayEvening = new Date("2026-12-08T15:20:00Z"); // 18:20 in Nairobi
const wednesdayMorning = new Date("2026-12-09T02:10:00Z"); // 05:10 in Nairobi

describe("reminder schedule", () => {
  it("uses Nairobi dates, not UTC", () => {
    expect(nairobiDate(new Date("2026-12-08T22:30:00Z"))).toEqual({ ymd: "2026-12-09", weekday: 3 });
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
  it("evening run reminds about tomorrow's collection only", () => {
    expect(collectionToRemind("evening", tuesdayEvening, 3)).toBe("2026-12-09");
    expect(collectionToRemind("evening", tuesdayEvening, 4)).toBeNull();
  });
  it("morning run reminds about today's collection only", () => {
    expect(collectionToRemind("morning", wednesdayMorning, 3)).toBe("2026-12-09");
    expect(collectionToRemind("morning", tuesdayEvening, 3)).toBeNull();
  });
  it("builds the collection time in Nairobi", () => {
    expect(collectionInstant("2026-12-09", "07:00").toISOString()).toBe("2026-12-09T04:00:00.000Z");
  });
});
