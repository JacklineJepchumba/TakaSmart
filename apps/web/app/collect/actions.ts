"use server";

import { redirect } from "next/navigation";
import { getCollector } from "@/lib/collector";
import { recordPickup } from "@/lib/pickups";

export interface PickupFormState {
  error?: string;
}

export async function recordPickupAction(_prev: PickupFormState, form: FormData): Promise<PickupFormState> {
  const collector = await getCollector();
  const result = await recordPickup(collector, {
    linerCode: String(form.get("linerCode") ?? ""),
    weightKg: String(form.get("weightKg") ?? ""),
    contaminated: form.get("contaminated") === "on",
    note: String(form.get("note") ?? ""),
    clientEventId: String(form.get("clientEventId") ?? ""),
  });
  if (!result.ok) return { error: result.error };
  redirect(`/collect/done?e=${result.eventId}`);
}
