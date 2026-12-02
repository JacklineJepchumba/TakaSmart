import "server-only";

/** Vercel Cron sends "Authorization: Bearer $CRON_SECRET" when CRON_SECRET is set in the project. */
export function isCronRequest(req: Request) {
  const secret = process.env.CRON_SECRET;
  return Boolean(secret) && req.headers.get("authorization") === `Bearer ${secret}`;
}
