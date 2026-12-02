import { NextResponse } from "next/server";
import { SESSION_COOKIE } from "@/lib/session";

/**
 * Clears the session and goes back to /signin. Only for stale sessions (lib/data.ts redirects here).
 * Never link to this with <Link>: prefetching would sign people out. Use signOutAction instead.
 */
export function GET(request: Request) {
  const res = NextResponse.redirect(new URL("/signin", request.url));
  res.cookies.delete(SESSION_COOKIE);
  return res;
}
