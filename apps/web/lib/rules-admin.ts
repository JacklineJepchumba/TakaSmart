/**
 * Sorting rules editor and review queue (F15). Rules are shared by every estate.
 * Every change is audited and clears the rules cache so Taka and the guide use it at once.
 */
import "server-only";
import { getPrisma } from "@takasmart/db";
import { clearRulesCache } from "./rules";

const STREAMS = ["green", "blue", "black", "hazardous"] as const;

export interface RuleInput {
  nameEn: string;
  nameSw: string;
  aliases: string;
  stream: string;
  reasonEn: string;
  reasonSw: string;
  tipEn: string;
  tipSw: string;
  status: string;
}

export function readRuleForm(form: FormData): RuleInput {
  const f = (k: string) => String(form.get(k) ?? "").trim();
  return {
    nameEn: f("nameEn"),
    nameSw: f("nameSw"),
    aliases: f("aliases"),
    stream: f("stream"),
    reasonEn: f("reasonEn"),
    reasonSw: f("reasonSw"),
    tipEn: f("tipEn"),
    tipSw: f("tipSw"),
    status: f("status"),
  };
}

function validate(i: RuleInput) {
  if (!i.nameEn || !i.nameSw) return "Give the item a name in English and Swahili.";
  if (!STREAMS.includes(i.stream as (typeof STREAMS)[number])) return "Choose a liner.";
  if (!i.reasonEn) return "Add a short reason in English.";
  if (i.nameEn.length > 80 || i.reasonEn.length > 200) return "Keep names under 80 and reasons under 200 characters.";
  return null;
}

const toData = (i: RuleInput) => ({
  nameEn: i.nameEn,
  nameSw: i.nameSw,
  aliases: [...new Set(i.aliases.split(",").map((a) => a.trim().toLowerCase()).filter(Boolean))].slice(0, 20),
  stream: i.stream as (typeof STREAMS)[number],
  reasonEn: i.reasonEn,
  reasonSw: i.reasonSw || null,
  tipEn: i.tipEn || null,
  tipSw: i.tipSw || null,
  status: i.status === "approved" ? ("approved" as const) : ("draft" as const),
});

export async function saveRule(id: string | null, input: RuleInput, actor: string) {
  const error = validate(input);
  if (error) return { ok: false as const, error };
  const prisma = getPrisma();
  const data = toData(input);
  const before = id ? await prisma.sortItem.findUnique({ where: { id } }) : null;
  if (id && !before) return { ok: false as const, error: "Rule not found." };
  const saved = id ? await prisma.sortItem.update({ where: { id }, data }) : await prisma.sortItem.create({ data });
  await prisma.auditLog.create({
    data: { actor, action: id ? "rule.update" : "rule.create", entity: `sort_item:${saved.id}`, before: before ?? undefined, after: saved },
  });
  clearRulesCache();
  return { ok: true as const, id: saved.id };
}

export async function deleteRule(id: string, actor: string) {
  const prisma = getPrisma();
  const before = await prisma.sortItem.findUnique({ where: { id } });
  if (!before) return;
  await prisma.$transaction([
    prisma.sortQuery.updateMany({ where: { matchedItemId: id }, data: { matchedItemId: null } }),
    prisma.sortItem.delete({ where: { id } }),
    prisma.auditLog.create({ data: { actor, action: "rule.delete", entity: `sort_item:${id}`, before } }),
  ]);
  clearRulesCache();
}

export async function listRules(search?: string) {
  const q = search?.trim();
  return getPrisma().sortItem.findMany({
    where: q
      ? { OR: [{ nameEn: { contains: q, mode: "insensitive" } }, { nameSw: { contains: q, mode: "insensitive" } }, { aliases: { has: q.toLowerCase() } }] }
      : {},
    orderBy: [{ stream: "asc" }, { nameEn: "asc" }],
  });
}

export async function reviewQueue() {
  return getPrisma().sortQuery.findMany({
    where: { needsReview: true },
    orderBy: { createdAt: "desc" },
    take: 100,
    select: { id: true, inputText: true, createdAt: true, confidence: true, source: true },
  });
}

/** Resolve a question: optionally add its text as an alias of an existing rule. */
export async function resolveQuery(queryId: string, actor: string, addAliasTo?: string) {
  const prisma = getPrisma();
  const q = await prisma.sortQuery.findUnique({ where: { id: queryId } });
  if (!q) return;
  if (addAliasTo) {
    const rule = await prisma.sortItem.findUnique({ where: { id: addAliasTo } });
    if (rule) {
      const alias = q.inputText.toLowerCase().replace(/[?!.]/g, "").replace(/^(where (do|does)|what about|wapi)\s+/i, "").trim().slice(0, 60);
      await prisma.sortItem.update({ where: { id: rule.id }, data: { aliases: [...new Set([...rule.aliases, alias])] } });
      clearRulesCache();
    }
  }
  await prisma.sortQuery.update({ where: { id: queryId }, data: { needsReview: false, matchedItemId: addAliasTo ?? q.matchedItemId } });
  await prisma.auditLog.create({ data: { actor, action: "query.resolve", entity: `sort_query:${queryId}`, after: { addAliasTo: addAliasTo ?? null } } });
}
