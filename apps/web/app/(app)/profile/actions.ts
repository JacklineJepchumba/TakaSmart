"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getPrisma } from "@takasmart/db";
import { getAccount, NOTICE_VERSION, PRIVACY_CONSENT } from "@/lib/account";
import { MESSAGES_CONSENT, notifyUser } from "@/lib/messaging";
import { setLangCookie } from "@/lib/lang";
import { endSession } from "@/lib/session";
import type { Lang } from "@/lib/i18n";

export async function setLanguageAction(lang: Lang) {
  if (lang !== "en" && lang !== "sw") return;
  await setLangCookie(lang);
  const account = await getAccount();
  if (account?.user) await getPrisma().user.update({ where: { id: account.user.id }, data: { language: lang } });
  revalidatePath("/", "layout");
}

export async function setRemindersAction(on: boolean) {
  const account = await getAccount();
  if (!account?.user) return;
  await getPrisma().user.update({ where: { id: account.user.id }, data: { remindersEnabled: on } });
  revalidatePath("/profile");
}

/** Messages consent: withdrawing stops all messages (docs: privacy practices). */
export async function setMessagesAction(on: boolean) {
  const account = await getAccount();
  if (!account?.user) return;
  const prisma = getPrisma();
  if (on) {
    await prisma.consent.create({
      data: { userId: account.user.id, purpose: MESSAGES_CONSENT, version: NOTICE_VERSION, grantedAt: new Date() },
    });
  } else {
    await prisma.consent.updateMany({
      where: { userId: account.user.id, purpose: MESSAGES_CONSENT, withdrawnAt: null },
      data: { withdrawnAt: new Date() },
    });
    // No consent row yet (accepted before this setting existed): record the withdrawal.
    const any = await prisma.consent.count({ where: { userId: account.user.id, purpose: MESSAGES_CONSENT } });
    if (!any) {
      await prisma.consent.create({
        data: { userId: account.user.id, purpose: MESSAGES_CONSENT, version: NOTICE_VERSION, grantedAt: new Date(), withdrawnAt: new Date() },
      });
    }
  }
  revalidatePath("/profile");
}

/** First sign-in: accept the privacy notice, choose language and reminders. */
export async function acceptPrivacyAction(form: FormData) {
  const account = await getAccount();
  if (!account?.user) redirect("/");
  const lang: Lang = form.get("lang") === "sw" ? "sw" : "en";
  const reminders = form.get("reminders") === "on";
  const now = new Date();
  const prisma = getPrisma();
  await prisma.$transaction([
    prisma.consent.create({ data: { userId: account.user.id, purpose: PRIVACY_CONSENT, version: NOTICE_VERSION, grantedAt: now } }),
    prisma.consent.create({ data: { userId: account.user.id, purpose: MESSAGES_CONSENT, version: NOTICE_VERSION, grantedAt: now } }),
    prisma.user.update({ where: { id: account.user.id }, data: { language: lang, remindersEnabled: reminders } }),
  ]);
  await setLangCookie(lang);
  await notifyUser(account.user.id, "welcome", { name: account.user.name?.split(" ")[0] ?? "" }).catch(() => {});
  redirect("/");
}

export async function declinePrivacyAction() {
  await endSession();
  redirect("/signin");
}

/**
 * "Delete my data": personal details are erased, messages and questions removed, consent
 * withdrawn. Anonymous pickup weights stay in estate totals; the credit ledger is append-only,
 * so its rows stay but no longer point to a person.
 */
export async function deleteMyDataAction(form: FormData) {
  const account = await getAccount();
  if (!account?.user) redirect("/profile");
  const confirm = String(form.get("confirm") ?? "").trim().toUpperCase();
  if (confirm !== "DELETE" && confirm !== "FUTA") redirect("/profile/delete?error=1");
  const id = account.user.id;
  const now = new Date();
  const prisma = getPrisma();
  await prisma.$transaction([
    prisma.message.deleteMany({ where: { userId: id } }),
    prisma.sortQuery.updateMany({ where: { userId: id }, data: { userId: null } }),
    prisma.consent.updateMany({ where: { userId: id, withdrawnAt: null }, data: { withdrawnAt: now } }),
    prisma.user.update({
      where: { id },
      data: { name: null, phone: null, email: null, passwordHash: null, remindersEnabled: false, deletedAt: now },
    }),
    prisma.auditLog.create({ data: { actor: id, action: "resident.delete_data", entity: `user:${id}` } }),
  ]);
  await endSession();
  redirect("/signin?deleted=1");
}
