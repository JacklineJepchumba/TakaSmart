/**
 * Sends a templated message to a user through the configured channel (simulator or SMS)
 * and logs it in `messages`, which is also the resident's inbox.
 * Rules: deleted users get nothing; reminders/nudges respect the reminders setting;
 * withdrawing consent for messages stops everything except sign-in codes.
 */
import "server-only";
import { getPrisma } from "@takasmart/db";
import { getChannel, render, type Lang, type TemplateKey } from "@takasmart/channels";

const REMINDER_KEYS = new Set<TemplateKey>(["reminder_evening", "reminder_morning", "nudge_inactive"]);
export const MESSAGES_CONSENT = "messages";

type Vars = Record<string, string | number>;

export async function notifyUser(
  userId: string,
  key: TemplateKey,
  vars: Vars | ((lang: Lang) => Vars) = {},
): Promise<"simulated" | "sent" | "failed" | "skipped"> {
  const prisma = getPrisma();
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      phone: true,
      language: true,
      deletedAt: true,
      remindersEnabled: true,
      consents: { where: { purpose: MESSAGES_CONSENT }, orderBy: { grantedAt: "desc" }, take: 1 },
    },
  });
  if (!user || user.deletedAt || !user.phone) return "skipped";
  if (REMINDER_KEYS.has(key) && !user.remindersEnabled) return "skipped";
  if (key !== "otp" && user.consents[0]?.withdrawnAt) return "skipped";

  const lang = user.language as Lang;
  const body = render(key, lang, typeof vars === "function" ? vars(lang) : vars);
  const channel = getChannel();
  const result = await channel.send(user.phone, body);
  await prisma.message.create({
    data: {
      userId,
      channel: channel.name,
      direction: "out",
      templateKey: key,
      // Never keep sign-in codes in the log.
      body: key === "otp" ? body.replace(/\d{6}/, "••••••") : body,
      status: result.status,
    },
  });
  return result.status;
}

/** Sends to every active resident of a household. */
export async function notifyHousehold(householdId: string, key: TemplateKey, vars: Vars | ((lang: Lang) => Vars) = {}) {
  const residents = await getPrisma().user.findMany({
    where: { householdId, role: "resident", deletedAt: null },
    select: { id: true },
  });
  const results = [];
  for (const r of residents) results.push(await notifyUser(r.id, key, vars));
  return results;
}

/** Formats grams as kg for messages: 4200 → "4.2". */
export const kgText = (grams: number) => (Math.round(grams / 100) / 10).toFixed(1);
