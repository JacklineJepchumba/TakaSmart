import { NextResponse, type NextRequest } from "next/server";

/**
 * Send visitors without a session cookie to /signin. The cookie's signature is checked
 * by the pages themselves (lib/session.ts); this is only a fast first gate.
 */
export function proxy(request: NextRequest) {
  if (request.cookies.has("ts_session")) return NextResponse.next();
  if (request.nextUrl.pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Sign in or open the demo first" }, { status: 401 });
  }
  const to = request.nextUrl.pathname.startsWith("/manage") ? "/manage/signin" : "/signin";
  return NextResponse.redirect(new URL(to, request.url));
}

export const config = {
  // Everything except the sign-in page, cron jobs (they check CRON_SECRET), Next internals and static files.
  matcher: ["/((?!signin|manage/signin|l/|api/cron|sw\\.js|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|ico|webp|woff2?)$).*)"],
};
