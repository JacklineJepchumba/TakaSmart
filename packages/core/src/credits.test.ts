import { describe, it, expect } from "vitest";
import { computeCredits } from "./credits";

describe("computeCredits", () => {
  it("matches the worked example (KES 40,000 revenue, 400 kg)", () => {
    const r = computeCredits(4_000_000, 15, [
      { householdId: "A1", grams: 20_000 },
      { householdId: "B4", grams: 8_000 },
      { householdId: "C2", grams: 0 },
      { householdId: "rest", grams: 372_000 },
    ]);
    expect(r.poolCents).toBe(600_000);
    expect(r.credits.find((c) => c.householdId === "A1")!.amountCents).toBe(30_000);
    expect(r.credits.find((c) => c.householdId === "B4")!.amountCents).toBe(12_000);
    expect(r.credits.find((c) => c.householdId === "C2")).toBeUndefined();
    expect(r.carryOverCents).toBe(0);
  });
  it("pays nothing on zero revenue or zero verified weight", () => {
    expect(computeCredits(0, 15, [{ householdId: "a", grams: 100 }]).credits).toEqual([]);
    expect(computeCredits(100_000, 15, [{ householdId: "a", grams: 0 }]).credits).toEqual([]);
  });
  it("never pays out more than the pool; remainder is carried over", () => {
    const r = computeCredits(1_000, 15, [{ householdId: "a", grams: 1 }, { householdId: "b", grams: 1 }, { householdId: "c", grams: 1 }]);
    const paid = r.credits.reduce((s, c) => s + c.amountCents, 0);
    expect(paid + r.carryOverCents).toBe(r.poolCents);
    expect(paid).toBeLessThanOrEqual(r.poolCents);
  });
});
