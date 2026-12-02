/**
 * Sort-rule lookup ("which liner does this go in?").
 * Pure and dependency-free so the web app, the chatbot simulator and later the
 * WhatsApp channel can all share it. Rules come from packages/db/seed/sort-items.json
 * (unofficial draft, pending TakaTaka review).
 */
export type Stream = "green" | "blue" | "black" | "hazardous";

export interface SortRule {
  nameEn: string;
  nameSw: string;
  aliases: string[];
  stream: Stream;
  reasonEn: string;
  reasonSw?: string | null;
  tipEn?: string | null;
  tipSw?: string | null;
  status?: string;
}

export interface SortMatch {
  rule: SortRule;
  score: number;
}

const STOP = new Set([
  "a", "an", "the", "and", "or", "of", "in", "into", "on", "to", "for", "with", "my", "is", "it",
  "do", "does", "can", "i", "put", "goes", "go", "where", "which", "what", "liner", "bag", "bin",
  "should", "throw", "about", "other", "some", "please", "na", "ya", "la", "wa", "za",
]);

export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function stem(word: string): string {
  if (word.length > 4 && word.endsWith("ies")) return word.slice(0, -3) + "y";
  if (word.length > 3 && word.endsWith("es") && !word.endsWith("ses")) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith("s")) return word.slice(0, -1);
  return word;
}

export function tokens(text: string): string[] {
  return normalize(text)
    .split(" ")
    .filter((w) => w.length > 1 && !STOP.has(w))
    .map(stem);
}

/** Words in a rule that, when present in the query, should flip the match (e.g. "clean" vs "dirty"). */
const QUALIFIERS = ["clean", "dirty", "greasy"];

/**
 * Score every rule against the query and return the best matches, best first.
 * Phrase hits on the full name or an alias score highest; otherwise it is the share
 * of the rule's name words found in the query.
 */
export function findSortRules(query: string, rules: SortRule[], limit = 3): SortMatch[] {
  const q = normalize(query);
  const qTokens = new Set(tokens(query));
  if (qTokens.size === 0) return [];

  const scored: SortMatch[] = [];
  for (const rule of rules) {
    const names = [rule.nameEn, rule.nameSw, ...rule.aliases];
    let score = 0;
    for (const name of names) {
      const n = normalize(name);
      if (n && q.includes(n)) score = Math.max(score, 1);
      const nTokens = tokens(name).filter((t) => !QUALIFIERS.includes(t));
      if (nTokens.length === 0) continue;
      const hits = nTokens.filter((t) => qTokens.has(t)).length;
      // Partial name hit: weight by how much of the query it explains too.
      if (hits > 0) score = Math.max(score, 0.5 * (hits / nTokens.length) + 0.4 * (hits / qTokens.size));
    }
    if (score === 0) continue;
    // Qualifiers decide between near-duplicates ("pizza box, clean" vs "pizza box, greasy").
    const ruleText = normalize(rule.nameEn);
    for (const qual of QUALIFIERS) {
      if (ruleText.includes(qual)) score += qTokens.has(qual) ? 0.2 : -0.05;
    }
    scored.push({ rule, score });
  }
  return scored.sort((a, b) => b.score - a.score).slice(0, limit);
}

export const STREAM_LABEL: Record<Stream, { en: string; sw: string }> = {
  green: { en: "Green liner (compost)", sw: "Mfuko wa kijani (mboji)" },
  blue: { en: "Blue liner (recyclables)", sw: "Mfuko wa bluu (vinavyorejelezwa)" },
  black: { en: "Black liner (general waste)", sw: "Mfuko mweusi (taka za kawaida)" },
  hazardous: { en: "Hazardous: separate drop-off", sw: "Hatari: peleka mahali maalum" },
};
