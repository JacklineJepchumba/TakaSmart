import { isCronRequest } from "@/lib/cron";
import { purgeExpiredPhotos } from "@/lib/photos";

/** Photo clean-up on its own (the morning job also runs it). Needs CRON_SECRET. */
export async function GET(req: Request) {
  if (!isCronRequest(req)) return new Response("Unauthorized", { status: 401 });
  return Response.json({ removed: await purgeExpiredPhotos() });
}
