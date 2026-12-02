/**
 * The signed-in resident's account settings and consent (Kenya Data Protection Act 2019:
 * consent at sign-up with a versioned notice, withdrawal stops messaging, deletion on request).
 */
import "server-only";
import { getPrisma, hasDatabase } from "@takasmart/db";
import { getSession } from "./session";
import { MESSAGES_CONSENT } from "./messaging";

export const PRIVACY_CONSENT = "privacy";
export const NOTICE_VERSION = "2026-12-v1";

export async function getAccount() {
  const session = await getSession();
  if (!session || session.role !== "resident") return null;
  if (session.demo || !session.sub || !hasDatabase()) return { session, user: null, consentNeeded: false, messagesOn: true };
  const user = await getPrisma().user.findUnique({
    where: { id: session.sub },
    select: {
      id: true,
      name: true,
      phone: true,
      language: true,
      remindersEnabled: true,
      deletedAt: true,
      consents: { orderBy: { grantedAt: "desc" } },
    },
  });
  if (!user || user.deletedAt) return null;
  const privacy = user.consents.find((c) => c.purpose === PRIVACY_CONSENT && !c.withdrawnAt);
  const messages = user.consents.find((c) => c.purpose === MESSAGES_CONSENT);
  return {
    session,
    user,
    consentNeeded: !privacy,
    messagesOn: !messages || !messages.withdrawnAt,
  };
}

/** True if this resident still has to accept the privacy notice (never for the demo). */
export async function needsConsent(userId: string) {
  const ok = await getPrisma().consent.findFirst({
    where: { userId, purpose: PRIVACY_CONSENT, withdrawnAt: null },
    select: { id: true },
  });
  return !ok;
}
