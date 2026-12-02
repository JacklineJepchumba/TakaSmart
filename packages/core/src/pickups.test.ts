import { describe, it, expect } from "vitest";
import { describeContamination, incidentLevel, normalizeLinerCode, parseWeightKg } from "./pickups";

describe("parseWeightKg", () => {
  it("reads the ways collectors type weights", () => {
    expect(parseWeightKg("4.2")).toBe(4200);
    expect(parseWeightKg("4,2")).toBe(4200);
    expect(parseWeightKg("4.25 kg")).toBe(4250);
    expect(parseWeightKg(" 12 ")).toBe(12000);
    expect(parseWeightKg(3.7)).toBe(3700);
  });
  it("rejects empty, negative, tiny or impossible weights", () => {
    for (const w of ["", "abc", "-1", "0", "0.05", "51", "4.2.1"]) expect(parseWeightKg(w)).toBeNull();
  });
});

describe("normalizeLinerCode", () => {
  it("accepts plain codes and links", () => {
    expect(normalizeLinerCode(" demo-012 ")).toBe("DEMO-012");
    expect(normalizeLinerCode("https://takasmart.app/l/DEMO-012")).toBe("DEMO-012");
    expect(normalizeLinerCode("https://x.test/scan?code=demo-007")).toBe("DEMO-007");
  });
  it("rejects junk", () => {
    for (const c of ["", "!!", "a", "https://", "DROP TABLE liners;"]) expect(normalizeLinerCode(c)).toBeNull();
  });
});

describe("incidentLevel", () => {
  it("educates first, then warns, then repeats", () => {
    expect(incidentLevel(0)).toBe("educate");
    expect(incidentLevel(1)).toBe("warning");
    expect(incidentLevel(2)).toBe("repeat_warning");
    expect(incidentLevel(7)).toBe("repeat_warning");
  });
});

describe("describeContamination", () => {
  it("turns quick notes into the item and the right liner, in both languages", () => {
    expect(describeContamination("Plastic bag in the green liner", "en")).toEqual({ item: "a plastic bag", stream: "black" });
    expect(describeContamination("Glass or metal mixed in", "sw")).toEqual({ item: "kioo au chuma", stream: "blue" });
  });
  it("keeps free-text notes and falls back when empty", () => {
    expect(describeContamination("old shoes", "en")).toEqual({ item: "old shoes", stream: "black" });
    expect(describeContamination("", "en").item).toBe("items that don't belong");
  });
});
