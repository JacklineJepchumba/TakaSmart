/**
 * Sorting rules: from the sort_items table when a database is set (so edits in the manager
 * dashboard apply straight away), otherwise the seed file. Cached briefly per server instance.
 */
import "server-only";
import { getPrisma, hasDatabase } from "@takasmart/db";
import type { SortRule } from "@takasmart/core";
import { rules as seedRules } from "./streams";

let cached: { at: number; rules: SortRule[] } | null = null;
const TTL_MS = 30_000;

export async function getRules(): Promise<SortRule[]> {
  if (!hasDatabase()) return seedRules;
  if (cached && Date.now() - cached.at < TTL_MS) return cached.rules;
  const rows = await getPrisma().sortItem.findMany({ orderBy: { nameEn: "asc" } });
  const rules: SortRule[] = rows.length
    ? rows.map((r) => ({
        nameEn: r.nameEn,
        nameSw: r.nameSw,
        aliases: r.aliases,
        stream: r.stream,
        reasonEn: r.reasonEn,
        reasonSw: r.reasonSw,
        tipEn: r.tipEn,
        tipSw: r.tipSw,
        status: r.status,
      }))
    : seedRules;
  cached = { at: Date.now(), rules };
  return rules;
}

/** Call after editing rules so the next request sees the change. */
export function clearRulesCache() {
  cached = null;
}
