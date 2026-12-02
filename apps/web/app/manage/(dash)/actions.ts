"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getManager, pickManagedEstate } from "@/lib/manager";
import { confirmRun } from "@/lib/credit-runs";
import { decideRedemption } from "@/lib/redemptions";

export async function confirmRunAction(form: FormData) {
  const manager = await getManager();
  const estate = pickManagedEstate(manager, String(form.get("estateId") ?? ""));
  if (!estate || estate.id !== form.get("estateId")) redirect("/manage/credits");
  if (manager.isDemo) redirect(`/manage/credits?error=${encodeURIComponent("The manager demo is view-only.")}`);
  const res = await confirmRun(
    {
      estateId: estate.id,
      periodStart: String(form.get("start") ?? ""),
      periodEnd: String(form.get("end") ?? ""),
      netRevenueKes: String(form.get("revenue") ?? ""),
    },
    manager.id,
    String(form.get("note") ?? ""),
  );
  if (!res.ok) redirect(`/manage/credits?estate=${estate.id}&error=${encodeURIComponent(res.error)}`);
  revalidatePath("/manage", "layout");
  redirect(`/manage/credits?estate=${estate.id}&done=${res.runId}`);
}

export async function decideRedemptionAction(form: FormData) {
  const manager = await getManager();
  const id = String(form.get("id") ?? "");
  const decision = String(form.get("decision") ?? "");
  if (manager.isDemo) redirect(`/manage/redemptions?error=${encodeURIComponent("The manager demo is view-only.")}`);
  if (decision !== "approve" && decision !== "reject" && decision !== "deliver") redirect("/manage/redemptions");
  const res = await decideRedemption(id, decision, manager.id, manager.estates.map((e) => e.id));
  revalidatePath("/manage", "layout");
  if (!res.ok) redirect(`/manage/redemptions?error=${encodeURIComponent(res.error)}`);
  redirect("/manage/redemptions");
}
