/**
 * Rules for recording pickups (collector app). Pure functions, shared by the form,
 * the server action and the offline sync.
 */

export const MIN_WEIGHT_G = 100; // 0.1 kg
export const MAX_WEIGHT_G = 50_000; // 50 kg: more than one liner can hold, so it's a typo

/** "4.2", "4,2", "4.25 kg" → 4200 (grams, rounded to 10 g). Null if not a sensible liner weight. */
export function parseWeightKg(input: string | number): number | null {
  const text = String(input).trim().toLowerCase().replace(/\s*kgs?$/, "").replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(text)) return null;
  const grams = Math.round(Number(text) * 100) * 10;
  return grams >= MIN_WEIGHT_G && grams <= MAX_WEIGHT_G ? grams : null;
}

/**
 * Liner QR codes may hold just the code ("DEMO-012") or a link ending in it
 * ("https://takasmart.app/l/DEMO-012"). Returns the code in upper case, or null.
 */
export function normalizeLinerCode(raw: string): string | null {
  let text = raw.trim();
  if (/^https?:\/\//i.test(text)) {
    try {
      const url = new URL(text);
      text = url.searchParams.get("code") ?? url.pathname.split("/").filter(Boolean).pop() ?? "";
    } catch {
      return null;
    }
  }
  text = text.toUpperCase().replace(/\s+/g, "");
  return /^[A-Z0-9][A-Z0-9-]{2,39}$/.test(text) ? text : null;
}

export type IncidentLevel = "educate" | "warning" | "repeat_warning";

/**
 * Progressive contamination response (docs F11): the first flag educates, the second warns,
 * later ones are repeat warnings. Never changes credits.
 */
export function incidentLevel(previousIncidents: number): IncidentLevel {
  if (previousIncidents <= 0) return "educate";
  if (previousIncidents === 1) return "warning";
  return "repeat_warning";
}

export const INCIDENT_MESSAGE: Record<IncidentLevel, string> = {
  educate: "A friendly tip on what goes in the green liner",
  warning: "A reminder that the green liner is for food and garden waste only",
  repeat_warning: "A repeat reminder, and the estate manager is told",
};

/**
 * Quick notes a collector can tap when flagging contamination, with what the resident is told:
 * the item (English/Swahili) and which liner it belongs in.
 */
export const CONTAMINATION_DETAILS = {
  "Plastic bag in the green liner": { item: { en: "a plastic bag", sw: "mfuko wa plastiki" }, stream: "black" },
  "Plastic or packaging mixed in": { item: { en: "plastic packaging", sw: "vifungashio vya plastiki" }, stream: "blue" },
  "Glass or metal mixed in": { item: { en: "glass or metal", sw: "kioo au chuma" }, stream: "blue" },
  "Hazardous item (battery, medicine, sharp)": { item: { en: "a hazardous item", sw: "kitu hatari" }, stream: "hazardous" },
  "Liner not tied / leaking": { item: { en: "a leaking, untied liner", sw: "mfuko usiofungwa unaovuja" }, stream: "green" },
} as const;

export const CONTAMINATION_NOTES = Object.keys(CONTAMINATION_DETAILS) as (keyof typeof CONTAMINATION_DETAILS)[];

/** What to tell the resident for a collector's note (a quick note or free text). */
export function describeContamination(note: string | null | undefined, lang: "en" | "sw") {
  const known = note ? CONTAMINATION_DETAILS[note as keyof typeof CONTAMINATION_DETAILS] : undefined;
  if (known) return { item: known.item[lang], stream: known.stream as string };
  const text = (note ?? "").trim();
  return { item: text || (lang === "sw" ? "vitu visivyofaa" : "items that don't belong"), stream: "black" };
}
