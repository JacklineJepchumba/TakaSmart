import { isCronRequest } from "@/lib/cron";
import { sendCollectionReminders, sendInactivityNudges } from "@/lib/reminders";

/** Daily around 18:00 Nairobi (15:00 UTC): tomorrow's collection reminders and two-week nudges. */
export async function GET(req: Request) {
  if (!isCronRequest(req)) return new Response("Unauthorized", { status: 401 });
  const reminders = await sendCollectionReminders("evening");
  const nudges = await sendInactivityNudges();
  return Response.json({ reminders, nudges });
}
