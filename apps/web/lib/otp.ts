/**
 * Phone sign-in with one-time codes.
 * Only residents and collectors already registered by their estate can sign in (no self sign-up).
 * Codes go out through packages/channels: by SMS when CHANNEL_MODE=live (Africa's Talking),
 * otherwise the code is returned so the sign-in page can show it as a "simulated SMS".
 */
import "server-only";
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { normalizeKenyanPhone } from "@takasmart/core";
import { getPrisma } from "@takasmart/db";
import { getChannel } from "@takasmart/channels";
import { secret } from "./session";
import { notifyUser } from "./messaging";

const CODE_TTL_MS = 10 * 60 * 1000;
const RESEND_AFTER_MS = 30 * 1000;
const MAX_ATTEMPTS = 5;
const MAX_CODES_PER_HOUR = 5;

export const normalizePhone = normalizeKenyanPhone;

export const isSimulator = () => !getChannel().live;

const hashCode = (phone: string, code: string) => createHmac("sha256", secret()).update(`${phone}:${code}`).digest("hex");

export type RequestResult =
  | { ok: true; phone: string; simulatedCode?: string }
  | { ok: false; error: string };

export async function requestCode(rawPhone: string, now = new Date()): Promise<RequestResult> {
  const phone = normalizePhone(rawPhone);
  if (!phone) return { ok: false, error: "Enter a Kenyan mobile number, like 0712 345 678." };

  const prisma = getPrisma();
  const user = await prisma.user.findUnique({ where: { phone } });
  if (!user) {
    return { ok: false, error: "This number isn't registered with an estate yet. Ask your estate manager, or try the demo." };
  }
  if (user.role !== "resident" && user.role !== "collector") {
    return { ok: false, error: "Manager sign-in comes with the manager dashboard. For now, try the demo." };
  }

  const recent = await prisma.otpChallenge.findMany({
    where: { phone, createdAt: { gte: new Date(now.getTime() - 60 * 60 * 1000) } },
    orderBy: { createdAt: "desc" },
    select: { createdAt: true },
  });
  if (recent[0] && now.getTime() - recent[0].createdAt.getTime() < RESEND_AFTER_MS) {
    return { ok: false, error: "A code was just sent. Wait 30 seconds before asking for another." };
  }
  if (recent.length >= MAX_CODES_PER_HOUR) {
    return { ok: false, error: "Too many codes requested. Try again in an hour." };
  }

  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  await prisma.otpChallenge.create({
    data: { phone, codeHash: hashCode(phone, code), expiresAt: new Date(now.getTime() + CODE_TTL_MS) },
  });
  if (isSimulator()) return { ok: true, phone, simulatedCode: code };
  const sent = await notifyUser(user.id, "otp", { code });
  if (sent !== "sent") return { ok: false, error: "We couldn't send the SMS just now. Try again in a minute." };
  return { ok: true, phone };
}

export type VerifyResult = { ok: true; userId: string; role: "resident" | "collector" } | { ok: false; error: string };

export async function verifyCode(rawPhone: string, rawCode: string, now = new Date()): Promise<VerifyResult> {
  const phone = normalizePhone(rawPhone);
  const code = rawCode.replace(/\D/g, "");
  if (!phone || code.length !== 6) return { ok: false, error: "Enter the 6-digit code." };

  const prisma = getPrisma();
  const challenge = await prisma.otpChallenge.findFirst({
    where: { phone, consumedAt: null, expiresAt: { gt: now } },
    orderBy: { createdAt: "desc" },
  });
  if (!challenge) return { ok: false, error: "That code has expired. Ask for a new one." };
  if (challenge.attempts >= MAX_ATTEMPTS) return { ok: false, error: "Too many wrong tries. Ask for a new code." };

  await prisma.otpChallenge.update({ where: { id: challenge.id }, data: { attempts: { increment: 1 } } });
  const a = Buffer.from(challenge.codeHash);
  const b = Buffer.from(hashCode(phone, code));
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    const left = MAX_ATTEMPTS - challenge.attempts - 1;
    return { ok: false, error: left > 0 ? `Wrong code. ${left} ${left === 1 ? "try" : "tries"} left.` : "Wrong code. Ask for a new one." };
  }

  await prisma.otpChallenge.update({ where: { id: challenge.id }, data: { consumedAt: now } });
  const user = await prisma.user.findUnique({ where: { phone } });
  if (!user || (user.role !== "resident" && user.role !== "collector")) {
    return { ok: false, error: "This account can't sign in here." };
  }
  if (!user.phoneVerifiedAt) await prisma.user.update({ where: { id: user.id }, data: { phoneVerifiedAt: now } });
  return { ok: true, userId: user.id, role: user.role };
}
