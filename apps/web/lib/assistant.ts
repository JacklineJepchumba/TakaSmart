/**
 * "Taka", the in-app assistant. Two engines share one contract:
 *  - LLM (Claude) when LLM_API_KEY is set, grounded in the sort rules and the resident's data
 *  - a rule-based simulator otherwise, so the demo works offline and for free
 * Both return a reply plus optional navigation links the UI renders as buttons.
 */
import { findSortRules, STREAM_LABEL } from "@takasmart/core";
import { rules } from "./streams";
import { formatDate, formatKes, formatKg, nextPickup, verifiedGrams } from "./format";
import type { ResidentData } from "./types";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}
export interface NavAction {
  label: string;
  href: string;
}
export interface ChatReply {
  reply: string;
  actions: NavAction[];
  source: "llm" | "simulator";
}

/** Screens the assistant may send people to. Anything else is dropped. */
export const ROUTES: Record<string, string> = {
  "/": "Home: credits balance, liner categories, next pickup",
  "/pickups": "Pickups: next collection day and time, pickup history, warnings",
  "/guide": "Sort guide: full list of what goes in each liner (add #green, #blue, #black or #hazardous)",
  "/profile": "Profile: rewards, language and consent (coming soon)",
};

export function isAllowedHref(href: string) {
  const path = href.split("#")[0].split("?")[0];
  return path in ROUTES || /^\/pickups\/[\w-]{1,64}$/.test(path);
}

/* ------------------------------------------------------------------ */
/* Context shared by both engines                                      */
/* ------------------------------------------------------------------ */

export function residentContext({ resident, pickups }: ResidentData) {
  const next = nextPickup(resident);
  const history = pickups
    .map(
      (p) =>
        `- ${p.id}: ${formatDate(p.collectedAt)}, ${p.stream} liner, ${formatKg(p.weightG)}, ${
          p.contaminated ? `WARNING (${p.contaminationNote})` : "verified"
        }, collector ${p.collector}`,
    )
    .join("\n");
  return `Resident: ${resident.firstName}, ${resident.address}. Liner QR: ${resident.linerQr}.
Credits balance: ${formatKes(resident.balanceCents)}. Last credit run: ${resident.lastCreditRun ? `${resident.lastCreditRun.period}, ${formatKes(resident.lastCreditRun.amountCents)}` : "none yet"}.
Verified compost total: ${formatKg(verifiedGrams(pickups))}.
Next pickup: ${next.label}, ${next.dateText} at ${next.time}. Usual collector: ${resident.collector}.
Pickup history:
${history}`;
}

export function systemPrompt(data: ResidentData) {
  const ruleList = rules
    .map((r) => `- ${r.nameEn} (${r.nameSw}) -> ${r.stream}: ${r.reasonEn}${r.tipEn ? `. Tip: ${r.tipEn}` : ""}`)
    .join("\n");
  const routes = Object.entries(ROUTES)
    .map(([href, d]) => `- ${href}: ${d}`)
    .join("\n");

  return `You are Taka, the friendly assistant inside the TakaSmart app. TakaSmart helps households in a Nairobi estate sort waste into color-coded liners and earn compost credits.

How you help:
1. Sorting: tell people which liner an item goes in, using ONLY the rules below. If an item is not listed, say you are not sure, suggest the black liner as the safe default unless it could be hazardous, and suggest asking the collector. Never invent a rule.
2. Navigating the app: when a screen would help, call the show_link tool with that screen. You can call it up to 2 times.
3. Pickups and credits: answer from the resident data below.

How credits work: 15% of the net revenue from compost sales goes into a pool, which is shared between households by verified kg of green liner waste. Contaminated pickups don't count toward kg, but warnings never cost money. Residents see no projected credits until revenue is entered.

Style: short and warm, 1 to 3 sentences, plain words, no markdown headings. Reply in the language the person writes in (English or Swahili). The sorting rules are an unofficial draft pending TakaTaka's review; mention this only if asked how official the rules are.

Stay on topic (sorting, composting, pickups, credits, this app). Politely decline anything else.

SCREENS
${routes}
- /pickups/<id>: one pickup's details

SORT RULES (green = compost, blue = recyclables, black = general waste, hazardous = separate drop-off, never in a liner)
${ruleList}

RESIDENT DATA
${residentContext(data)}`;
}

/* ------------------------------------------------------------------ */
/* Simulator (no API key needed)                                       */
/* ------------------------------------------------------------------ */

const has = (text: string, words: string[]) => words.some((w) => new RegExp(`\\b${w}`, "i").test(text));

export function simulate(messages: ChatMessage[], { resident, pickups }: ResidentData): ChatReply {
  const last = [...messages].reverse().find((m) => m.role === "user")?.content ?? "";
  const reply = (text: string, actions: NavAction[] = []): ChatReply => ({ reply: text, actions, source: "simulator" });

  if (!last.trim() || has(last, ["hi", "hello", "hey", "habari", "jambo", "mambo", "sasa"]) && last.trim().split(/\s+/).length <= 3) {
    return reply(
      `Hi ${resident.firstName}! I'm Taka. Ask me where something goes, when your next pickup is, or how credits work.`,
      [{ label: "Open sort guide", href: "/guide" }],
    );
  }

  if (has(last, ["next pickup", "when.*(pickup|collect)", "collection day", "lini", "pickup day", "come"])) {
    const n = nextPickup(resident);
    return reply(
      `Your next pickup is ${n.label.toLowerCase() === "today" ? "today" : `${n.label}, ${n.dateText}`} from ${n.time}. Put your tied green liner outside the door before then.`,
      [{ label: "View pickups", href: "/pickups" }],
    );
  }

  if (has(last, ["warning", "contaminat", "why.*(flag|warn)", "onyo"])) {
    const w = pickups.find((p) => p.contaminated);
    if (w) {
      return reply(
        `Your ${formatDate(w.collectedAt, { day: "numeric", month: "long" })} pickup got a warning: ${w.contaminationNote} Warnings don't cost money, but that liner's kg didn't count toward credits.`,
        [{ label: "See that pickup", href: `/pickups/${w.id}` }],
      );
    }
  }

  if (has(last, ["credit", "balance", "money", "earn", "pesa", "salio", "how much", "redeem", "reward"])) {
    return reply(
      `You have ${formatKes(resident.balanceCents)} in compost credits. Credits come from compost sales: 15% of net revenue is shared by each household's verified kg. You've verified ${formatKg(verifiedGrams(pickups))} so far.`,
      [{ label: "Go to home", href: "/" }, { label: "Pickup history", href: "/pickups" }],
    );
  }

  if (has(last, ["history", "past pickup", "my pickups", "weigh"])) {
    return reply(`You've had ${pickups.length} pickups recently, ${formatKg(verifiedGrams(pickups))} verified in total.`, [
      { label: "View pickups", href: "/pickups" },
    ]);
  }

  const matches = findSortRules(last, rules, 2);
  if (matches.length > 0 && matches[0].score >= 0.3) {
    const r = matches[0].rule;
    const where =
      r.stream === "hazardous"
        ? `${r.nameEn}: hazardous. ${r.reasonEn}.`
        : `${r.nameEn}: ${STREAM_LABEL[r.stream].en}. ${r.reasonEn}.`;
    const alt = matches[1];
    const other =
      alt && alt.score >= 0.45 && alt.rule.stream !== r.stream ? ` But "${alt.rule.nameEn}" is ${alt.rule.stream}.` : "";
    return reply(where.replace(/\.\./g, ".") + other, [{ label: `See ${r.stream} items`, href: `/guide#${r.stream}` }]);
  }

  if (has(last, ["guide", "sort", "where", "which liner", "what goes"])) {
    return reply("Tell me the item (like \"eggshells\" or \"pizza box\") and I'll tell you the liner. Or browse the full guide.", [
      { label: "Open sort guide", href: "/guide" },
    ]);
  }

  return reply(
    "I'm not sure about that one. If it's an item, the black liner is the safe choice unless it could be hazardous; your collector can confirm. I can also help with pickups and credits.",
    [{ label: "Open sort guide", href: "/guide" }],
  );
}
