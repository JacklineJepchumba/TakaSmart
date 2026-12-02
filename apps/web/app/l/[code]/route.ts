import { NextResponse } from "next/server";
import { normalizeLinerCode } from "@takasmart/core";
import { getPrisma, hasDatabase } from "@takasmart/db";
import { getSession } from "@/lib/session";

/**
 * A liner QR sticker (F1). Scanning it opens the right place:
 * the household's resident → Ask Taka; a collector → the pickup form for that liner;
 * a manager → setup; anyone else → sign-in (where the demo is one tap away).
 */
export async function GET(req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code: raw } = await params;
  const code = normalizeLinerCode(decodeURIComponent(raw));
  const to = (path: string) => NextResponse.redirect(new URL(path, req.url));
  if (!code) return to("/signin?scan=invalid");

  const session = await getSession();
  if (session?.role === "collector") return to(`/collect/pickup?code=${encodeURIComponent(code)}`);
  if (session?.role === "manager") return to("/manage/setup");

  if (!hasDatabase()) return to(session ? "/assistant" : `/signin?scan=${encodeURIComponent(code)}`);
  const liner = await getPrisma().liner.findUnique({ where: { qrCode: code }, select: { householdId: true, active: true } });
  if (!liner?.active) return to(session ? "/" : "/signin?scan=invalid");

  if (session?.role === "resident" && session.sub) {
    const user = await getPrisma().user.findUnique({ where: { id: session.sub }, select: { householdId: true } });
    // Their own liner (or the demo): straight to Taka. Someone else's: home, nothing about that household is shown.
    return to(user?.householdId === liner.householdId ? "/assistant" : "/");
  }
  return to(`/signin?scan=${encodeURIComponent(code)}`);
}
