import { isCronRequest } from "@/lib/cron";
import { sendCollectionReminders } from "@/lib/reminders";
import { purgeExpiredPhotos } from "@/lib/photos";

/** Daily around 05:00 Nairobi (02:00 UTC): today's collection reminders and the photo clean-up. */
export async function GET(req: Request) {
  if (!isCronRequest(req)) return new Response("Unauthorized", { status: 401 });
  const reminders = await sendCollectionReminders("morning");
  const photosRemoved = await purgeExpiredPhotos();
  return Response.json({ reminders, photosRemoved });
}
