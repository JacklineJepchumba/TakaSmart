import { describe, it, expect } from "vitest";
import { normalizeKenyanPhone } from "./phone";

describe("normalizeKenyanPhone", () => {
  it("accepts the common ways people type a Kenyan number", () => {
    for (const n of ["0712345678", "0712 345 678", "712345678", "254712345678", "+254 712-345-678"]) {
      expect(normalizeKenyanPhone(n)).toBe("+254712345678");
    }
    expect(normalizeKenyanPhone("0112345678")).toBe("+254112345678");
  });
  it("rejects numbers that aren't Kenyan mobiles", () => {
    for (const n of ["", "12345", "0812345678", "07123456789", "+1 212 555 0100", "abc"]) {
      expect(normalizeKenyanPhone(n)).toBeNull();
    }
  });
});
