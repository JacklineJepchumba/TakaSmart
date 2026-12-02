"use server";

import { redirect } from "next/navigation";
import { getPrisma, hasDatabase } from "@takasmart/db";
import { endSession, startSession } from "@/lib/session";
import { requestCode, verifyCode } from "@/lib/otp";
import { setLangCookie } from "@/lib/lang";

export interface SignInState {
  step: "phone" | "code";
  phone?: string;
  simulatedCode?: string;
  error?: string;
  notice?: string;
}

const DEMO_PHONE = "+254700000012";
const COLLECTOR_DEMO_PHONE = "+254700000101";

/** One action for every step of the form; the submit button's `intent` says which. */
export async function signInAction(prev: SignInState, form: FormData): Promise<SignInState> {
  const intent = String(form.get("intent") ?? "send");
  if (!hasDatabase()) return { step: "phone", error: "Sign-in needs the database. You can still try the demo." };

  if (intent === "verify") {
    const phone = prev.phone ?? "";
    const res = await verifyCode(phone, String(form.get("code") ?? ""));
    if (!res.ok) return { ...prev, notice: undefined, error: res.error };
    await startSession({ sub: res.userId, demo: false, role: res.role });
    const user = await getPrisma().user.findUnique({ where: { id: res.userId }, select: { language: true } });
    if (user) await setLangCookie(user.language);
    redirect(res.role === "collector" ? "/collect" : "/");
  }

  if (intent === "change") return { step: "phone", phone: prev.phone };

  const raw = intent === "resend" ? prev.phone ?? "" : String(form.get("phone") ?? "");
  const res = await requestCode(raw);
  if (!res.ok) return { ...prev, step: intent === "resend" ? "code" : "phone", phone: intent === "resend" ? prev.phone : raw, notice: undefined, error: res.error };
  return { step: "code", phone: res.phone, simulatedCode: res.simulatedCode, notice: intent === "resend" ? "New code sent." : undefined };
}

/** Opens Wanjiru's demo household without signing in. */
export async function startDemoAction() {
  let sub: string | null = null;
  if (hasDatabase()) {
    const demo = await getPrisma().user.findFirst({
      where: { role: "resident", phone: process.env.DEMO_RESIDENT_PHONE || DEMO_PHONE },
      select: { id: true },
    });
    sub = demo?.id ?? null;
  }
  await startSession({ sub, demo: true, role: "resident" });
  redirect("/");
}

/** Opens the demo collector (Otieno), who serves Demo Estate. Needs the database. */
export async function startCollectorDemoAction() {
  if (!hasDatabase()) redirect("/signin");
  const demo = await getPrisma().user.findFirst({
    where: { role: "collector", phone: process.env.COLLECTOR_DEMO_PHONE || COLLECTOR_DEMO_PHONE },
    select: { id: true },
  });
  if (!demo) redirect("/signin");
  await startSession({ sub: demo.id, demo: true, role: "collector" });
  redirect("/collect");
}

export async function signOutAction() {
  await endSession();
  redirect("/signin");
}
