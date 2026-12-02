"use server";

import { redirect } from "next/navigation";
import { getCollector } from "@/lib/collector";
import { getPrisma } from "@takasmart/db";
import { recordPickup } from "@/lib/pickups";
import { readPhoto, savePickupPhoto } from "@/lib/photos";

export interface PickupFormState {
  error?: string;
}

export async function recordPickupAction(_prev: PickupFormState, form: FormData): Promise<PickupFormState> {
  const collector = await getCollector();
  const clientEventId = String(form.get("clientEventId") ?? "");

  // A retry of a pickup that already saved: don't store its photo twice.
  const already = await getPrisma().collectionEvent.findUnique({ where: { clientEventId }, select: { id: true, collectorId: true } });
  if (already?.collectorId === collector.id) redirect(`/collect/done?e=${already.id}`);

  const photo = await readPhoto(form.get("photo"));
  if (!photo.ok) return { error: photo.error };
  const photoId = photo.data ? await savePickupPhoto(photo.data, photo.mimeType) : null;

  const result = await recordPickup(collector, {
    linerCode: String(form.get("linerCode") ?? ""),
    weightKg: String(form.get("weightKg") ?? ""),
    contaminated: form.get("contaminated") === "on",
    note: String(form.get("note") ?? ""),
    clientEventId,
    photoId,
  });
  if (!result.ok) return { error: result.error };
  redirect(`/collect/done?e=${result.eventId}`);
}
