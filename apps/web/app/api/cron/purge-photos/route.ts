import { purgeExpiredPhotos } from "@/lib/photos";

/**
 * Daily clean-up of expired photos (see vercel.json). Vercel Cron sends
 * "Authorization: Bearer $CRON_SECRET" when CRON_SECRET is set in the project.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const removed = await purgeExpiredPhotos();
  return Response.json({ removed });
}
