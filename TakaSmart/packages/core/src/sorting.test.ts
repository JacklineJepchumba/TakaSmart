import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { findSortRules, type SortRule } from "./sorting";

const rules: SortRule[] = JSON.parse(
  readFileSync(new URL("../../db/seed/sort-items.json", import.meta.url), "utf8"),
);
const best = (q: string) => findSortRules(q, rules)[0]?.rule;

describe("findSortRules", () => {
  it("finds simple items in English", () => {
    expect(best("banana peel")?.stream).toBe("green");
    expect(best("where do eggshells go?")?.nameEn).toBe("Eggshells");
    expect(best("old batteries")?.stream).toBe("hazardous");
  });
  it("finds items by Swahili name", () => {
    expect(best("ganda la ndizi")?.nameEn).toBe("Banana peel");
  });
  it("uses clean/dirty/greasy to pick between near-duplicates", () => {
    expect(best("greasy pizza box")?.stream).toBe("black");
    expect(best("clean pizza box")?.stream).toBe("blue");
    expect(best("dirty yogurt cup")?.stream).toBe("black");
  });
  it("tells tea bags apart from tea leaves", () => {
    expect(best("tea bag")?.stream).toBe("black");
    expect(best("tea leaves")?.stream).toBe("green");
  });
  it("returns nothing for unrelated text", () => {
    expect(findSortRules("hello there", rules)).toEqual([]);
    expect(findSortRules("", rules)).toEqual([]);
  });
});
