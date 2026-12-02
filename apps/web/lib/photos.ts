/**
 * Pickup photos for the pilot, stored in Postgres (photos.data) as small JPEGs the phone
 * has already resized. Served only through /api/photos/[id] after an access check, and
 * deleted after PHOTO_RETENTION_DAYS (docs: 30-day default, open item to confirm).
 */
import "server-only";
import { getPrisma } from "@takasmart/db";
import type { Session } from "./session";

export const PHOTO_RETENTION_DAYS = Number(process.env.PHOTO_RETENTION_DAYS) || 30;
export const MAX_PHOTO_BYTES = 1_500_000;
const TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export type PhotoCheck = { ok: true; data: Buffer; mimeType: string } | { ok: false; error: string } | { ok: true; data: null };

/** Validates an uploaded File from a form. An empty file input means "no photo". */
export async function readPhoto(file: FormDataEntryValue | null): Promise<PhotoCheck> {
  if (!file || typeof file === "string" || file.size === 0) return { ok: true, data: null };
  if (!TYPES.has(file.type)) return { ok: false, error: "The photo must be a JPEG, PNG or WebP image." };
  if (file.size > MAX_PHOTO_BYTES) return { ok: false, error: "The photo is too large. Try again; it is shrunk before upload." };
  const data = Buffer.from(await file.arrayBuffer());
  // Check the file really is an image (magic bytes), not just labelled as one.
  const jpeg = data[0] === 0xff && data[1] === 0xd8;
  const png = data.subarray(0, 4).toString("hex") === "89504e47";
  const webp = data.subarray(0, 4).toString() === "RIFF" && data.subarray(8, 12).toString() === "WEBP";
  if (!jpeg && !png && !webp) return { ok: false, error: "That file isn't a photo." };
  return { ok: true, data, mimeType: file.type };
}

export async function savePickupPhoto(data: Buffer, mimeType: string, now = new Date()) {
  const photo = await getPrisma().photo.create({
    data: {
      storageKey: "db",
      purpose: "pickup",
      mimeType,
      bytes: data.length,
      data: new Uint8Array(data),
      expiresAt: new Date(now.getTime() + PHOTO_RETENTION_DAYS * 24 * 3600 * 1000),
    },
    select: { id: true },
  });
  return photo.id;
}

/**
 * Who may see a pickup photo: the resident of that household, or a collector assigned to
 * that household's estate. Returns the photo, or null (treated as not found).
 */
export async function getPhotoFor(session: Session, photoId: string, now = new Date()) {
  if (!session.sub) return null;
  const prisma = getPrisma();
  const photo = await prisma.photo.findUnique({
    where: { id: photoId },
    include: { events: { select: { householdId: true, household: { select: { estateId: true } } } } },
  });
  if (!photo?.data || photo.expiresAt <= now) return null;
  const event = photo.events[0];
  if (!event) return null;

  if (session.role === "resident") {
    const user = await prisma.user.findUnique({ where: { id: session.sub }, select: { householdId: true } });
    return user?.householdId === event.householdId ? photo : null;
  }
  const assigned = await prisma.collectorAssignment.findFirst({
    where: { collectorId: session.sub, estateId: event.household.estateId },
    select: { id: true },
  });
  return assigned ? photo : null;
}

/** Deletes expired photos (and unlinks them from pickups). Returns how many were removed. */
export async function purgeExpiredPhotos(now = new Date()) {
  const prisma = getPrisma();
  const expired = await prisma.photo.findMany({ where: { expiresAt: { lte: now } }, select: { id: true } });
  if (!expired.length) return 0;
  const ids = expired.map((p) => p.id);
  await prisma.$transaction([
    prisma.collectionEvent.updateMany({ where: { photoId: { in: ids } }, data: { photoId: null } }),
    prisma.sortQuery.updateMany({ where: { photoId: { in: ids } }, data: { photoId: null } }),
    prisma.photo.deleteMany({ where: { id: { in: ids } } }),
  ]);
  return ids.length;
}
