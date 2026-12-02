/**
 * Signed session cookie (no extra dependencies).
 * Value: base64url(JSON payload) + "." + base64url(HMAC-SHA256(payload, secret)).
 * A demo session is marked `demo: true` so the app can show the demo banner.
 * `role` decides which part of the app someone sees: residents "/" and collectors "/collect".
 */
import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export const SESSION_COOKIE = "ts_session";
const MAX_AGE_S = 60 * 60 * 24 * 30; // 30 days

export type SessionRole = "resident" | "collector" | "manager";

export interface Session {
  sub: string | null; // user id; null only for the demo when no database is configured
  demo: boolean;
  role: SessionRole;
  exp: number; // unix seconds
}

let warned = false;
export function secret(): string {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  if (process.env.DATABASE_URL) {
    // Fallback so a deploy without SESSION_SECRET still works. Set SESSION_SECRET for production.
    if (!warned && process.env.NODE_ENV === "production") {
      console.warn("[session] SESSION_SECRET is not set; deriving a key from DATABASE_URL. Set SESSION_SECRET.");
      warned = true;
    }
    return createHash("sha256").update(`takasmart-session:${process.env.DATABASE_URL}`).digest("hex");
  }
  // No database means demo data only, so the session can't unlock anything private.
  return "takasmart-demo-only-session-key";
}

const b64 = (b: Buffer | string) => Buffer.from(b).toString("base64url");
const sign = (data: string) => b64(createHmac("sha256", secret()).update(data).digest());

export function encodeSession(s: Omit<Session, "exp">, now = Date.now()): string {
  const payload = b64(JSON.stringify({ ...s, exp: Math.floor(now / 1000) + MAX_AGE_S }));
  return `${payload}.${sign(payload)}`;
}

export function decodeSession(value: string | undefined, now = Date.now()): Session | null {
  if (!value) return null;
  const [payload, sig] = value.split(".");
  if (!payload || !sig) return null;
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const s = JSON.parse(Buffer.from(payload, "base64url").toString()) as Session;
    if (typeof s.exp !== "number" || s.exp * 1000 < now) return null;
    return {
      sub: typeof s.sub === "string" ? s.sub : null,
      demo: Boolean(s.demo),
      // Cookies from before roles existed are residents.
      role: s.role === "collector" || s.role === "manager" ? s.role : "resident",
      exp: s.exp,
    };
  } catch {
    return null;
  }
}

export async function getSession(): Promise<Session | null> {
  return decodeSession((await cookies()).get(SESSION_COOKIE)?.value);
}

/** For pages: the current session, or a redirect to /signin. */
export async function requireSession(): Promise<Session> {
  const s = await getSession();
  if (!s) redirect("/signin");
  return s;
}

/** Where each role starts. */
export const HOME_FOR: Record<SessionRole, string> = { resident: "/", collector: "/collect", manager: "/manage" };

/** For manager pages: a manager session, or the staff sign-in. */
export async function requireManagerSession(): Promise<Session & { sub: string }> {
  const s = await getSession();
  if (!s) redirect("/manage/signin");
  if (s.role !== "manager" || !s.sub) redirect(HOME_FOR[s.role]);
  return s as Session & { sub: string };
}

/** For collector pages: a collector session, or back to where this person belongs. */
export async function requireCollectorSession(): Promise<Session & { sub: string }> {
  const s = await requireSession();
  if (s.role !== "collector" || !s.sub) redirect(HOME_FOR[s.role]);
  return s as Session & { sub: string };
}

export async function startSession(s: Omit<Session, "exp">) {
  (await cookies()).set(SESSION_COOKIE, encodeSession(s), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE_S,
  });
}

export async function endSession() {
  (await cookies()).delete(SESSION_COOKIE);
}
