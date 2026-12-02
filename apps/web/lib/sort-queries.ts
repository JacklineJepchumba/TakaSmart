/**
 * Logs residents' sorting questions (sort_queries). Questions with no clear rule match are
 * marked needsReview, so the manager can answer them and add a rule (F15).
 * Questions about pickups, credits or the app itself aren't logged.
 */
import "server-only";
import { getPrisma, hasDatabase } from "@takasmart/db";
import type { SortMatch } from "@takasmart/core";
import type { Session } from "./session";

const NOT_SORTING = /\b(pickup|collect|credit|balance|money|pesa|salio|reward|redeem|warning|onyo|history|lini|when|hello|hi|habari|jambo|thanks|asante)\b/i;
const CLEAR_MATCH = 0.45;

export async function logSortQuery(session: Session, text: string, match: SortMatch | null, engine: "llm" | "simulator") {
  if (!hasDatabase() || !text.trim() || NOT_SORTING.test(text)) return;
  const prisma = getPrisma();
  const item = match ? await prisma.sortItem.findFirst({ where: { nameEn: match.rule.nameEn }, select: { id: true } }) : null;
  const clear = Boolean(match && match.score >= CLEAR_MATCH);
  await prisma.sortQuery.create({
    data: {
      userId: session.demo ? null : session.sub,
      inputText: text.slice(0, 300),
      matchedItemId: clear ? item?.id ?? null : null,
      stream: clear ? match!.rule.stream : null,
      source: clear ? "rule" : engine === "llm" ? "fallback" : "none",
      confidence: match ? Math.round(match.score * 100) / 100 : null,
      needsReview: !clear,
    },
  });
}
