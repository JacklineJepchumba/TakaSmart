"use server";

import { revalidatePath } from "next/cache";
import { requestReward, type RequestResult } from "@/lib/credits";

export async function requestRewardAction(_prev: RequestResult | null, form: FormData): Promise<RequestResult> {
  const result = await requestReward(String(form.get("rewardId") ?? ""));
  if (result.ok) revalidatePath("/credits");
  return result;
}
