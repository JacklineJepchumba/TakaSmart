import { getPrisma } from "@takasmart/db";
import { getSession } from "@/lib/session";
import { getCollector } from "@/lib/collector";
import { recordPickup } from "@/lib/pickups";
import { MAX_PHOTO_BYTES, savePickupPhoto } from "@/lib/photos";

/**
 * Offline sync endpoint (docs: POST /collector/pickups). Idempotent on clientEventId,
 * so the phone can resend a queued pickup as often as it needs to.
 * Body: { clientEventId, linerCode, weightKg, contaminated, note, collectedAt, photo? (data URL) }
 */
export async function POST(req: Request) {
  const session = await getSession();
  if (!session || session.role !== "collector" || !session.sub) {
    return Response.json({ error: "Sign in again to sync" }, { status: 401 });
  }
  const collector = await getCollector();

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }
  const clientEventId = String(body.clientEventId ?? "");

  // Already saved (e.g. the phone lost signal before it saw the reply): answer the same way.
  const existing = await getPrisma().collectionEvent.findUnique({ where: { clientEventId }, select: { id: true, collectorId: true } });
  let photoId: string | null = null;
  if (!existing && typeof body.photo === "string" && body.photo) {
    const match = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(body.photo);
    const data = match ? Buffer.from(match[1], "base64") : null;
    if (!data || data.length > MAX_PHOTO_BYTES || data[0] !== 0xff || data[1] !== 0xd8) {
      return Response.json({ error: "The photo couldn't be read. Remove it and sync again." }, { status: 400 });
    }
    photoId = await savePickupPhoto(data, "image/jpeg");
  }

  const result = await recordPickup(collector, {
    clientEventId,
    linerCode: String(body.linerCode ?? ""),
    weightKg: String(body.weightKg ?? ""),
    contaminated: body.contaminated === true,
    note: String(body.note ?? ""),
    collectedAt: typeof body.collectedAt === "string" ? body.collectedAt : undefined,
    photoId,
  });
  if (!result.ok) return Response.json({ error: result.error }, { status: 400 });
  return Response.json({ eventId: result.eventId, duplicate: result.duplicate, unitLabel: result.unitLabel });
}
