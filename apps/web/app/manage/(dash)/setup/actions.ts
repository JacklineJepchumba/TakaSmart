"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getManager, pickManagedEstate } from "@/lib/manager";
import * as setup from "@/lib/setup";

/** Runs a setup change for the manager's estate and comes back with a message. */
async function run(form: FormData, fn: (estateId: string, actor: string) => Promise<{ ok: true; message: string } | { ok: false; error: string }>) {
  const manager = await getManager();
  const estate = pickManagedEstate(manager, String(form.get("estateId") ?? ""));
  if (!estate) redirect("/manage/setup");
  const base = `/manage/setup?estate=${estate.id}`;
  if (manager.isDemo) redirect(`${base}&error=${encodeURIComponent("The manager demo is view-only.")}`);
  const res = await fn(estate.id, manager.id);
  revalidatePath("/manage", "layout");
  redirect(res.ok ? `${base}&ok=${encodeURIComponent(res.message)}` : `${base}&error=${encodeURIComponent(res.error)}`);
}

const s = (form: FormData, k: string) => String(form.get(k) ?? "");

export async function scheduleAction(form: FormData) {
  await run(form, (e, a) => setup.updateSchedule(e, Number(s(form, "day")), s(form, "time"), a));
}
export async function addHouseholdAction(form: FormData) {
  await run(form, (e, a) => setup.addHousehold(e, s(form, "unit"), a));
}
export async function replaceLinerAction(form: FormData) {
  await run(form, (e, a) => setup.replaceLiner(e, s(form, "householdId"), a));
}
export async function householdStatusAction(form: FormData) {
  await run(form, (e, a) => setup.setHouseholdStatus(e, s(form, "householdId"), s(form, "active") === "1", a));
}
export async function addPersonAction(form: FormData) {
  const role = s(form, "role") === "collector" ? "collector" : "resident";
  await run(form, (e, a) => setup.addPerson(e, { role, name: s(form, "name"), phone: s(form, "phone"), householdId: s(form, "householdId"), language: s(form, "language") }, a));
}
export async function unassignCollectorAction(form: FormData) {
  await run(form, (e, a) => setup.unassignCollector(e, s(form, "collectorId"), a));
}
export async function rewardAction(form: FormData) {
  await run(form, (_e, a) => setup.saveReward(s(form, "id") || null, s(form, "name"), s(form, "cost"), s(form, "active") !== "0", a));
}
