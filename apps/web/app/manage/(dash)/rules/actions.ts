"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getManager } from "@/lib/manager";
import { deleteRule, readRuleForm, resolveQuery, saveRule } from "@/lib/rules-admin";

const VIEW_ONLY = encodeURIComponent("The manager demo is view-only.");

export async function saveRuleAction(form: FormData) {
  const manager = await getManager();
  const id = String(form.get("id") ?? "") || null;
  if (manager.isDemo) redirect(`/manage/rules/${id ?? "new"}?error=${VIEW_ONLY}`);
  const res = await saveRule(id, readRuleForm(form), manager.id);
  const queryId = String(form.get("queryId") ?? "");
  if (!res.ok) redirect(`/manage/rules/${id ?? "new"}?error=${encodeURIComponent(res.error)}`);
  if (queryId) await resolveQuery(queryId, manager.id);
  revalidatePath("/manage/rules");
  redirect("/manage/rules?saved=1");
}

export async function deleteRuleAction(form: FormData) {
  const manager = await getManager();
  if (manager.isDemo) redirect(`/manage/rules?error=${VIEW_ONLY}`);
  await deleteRule(String(form.get("id") ?? ""), manager.id);
  revalidatePath("/manage/rules");
  redirect("/manage/rules");
}

export async function resolveQueryAction(form: FormData) {
  const manager = await getManager();
  if (manager.isDemo) redirect(`/manage/rules?error=${VIEW_ONLY}`);
  const ruleId = String(form.get("ruleId") ?? "") || undefined;
  await resolveQuery(String(form.get("queryId") ?? ""), manager.id, ruleId);
  revalidatePath("/manage/rules");
  redirect("/manage/rules");
}
