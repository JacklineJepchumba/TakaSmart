"use server";

import { redirect } from "next/navigation";
import { getPrisma, hasDatabase } from "@takasmart/db";
import { verifyPassword } from "@takasmart/db/password";
import { startSession } from "@/lib/session";

const MAX_FAILS = 5;
const WINDOW_MS = 15 * 60 * 1000;

export interface StaffSignInState {
  error?: string;
  email?: string;
}

/** Email + password for managers (docs: POST /auth/login, staff). 5 wrong tries lock the email for 15 minutes. */
export async function staffSignInAction(_prev: StaffSignInState, form: FormData): Promise<StaffSignInState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!hasDatabase()) return { email, error: "Staff sign-in needs the database." };
  if (!email || !password) return { email, error: "Enter your email and password." };

  const prisma = getPrisma();
  const fails = await prisma.auditLog.count({
    where: { action: "staff.login_failed", entity: `email:${email}`, createdAt: { gte: new Date(Date.now() - WINDOW_MS) } },
  });
  if (fails >= MAX_FAILS) return { email, error: "Too many wrong tries. Wait 15 minutes and try again." };

  const user = await prisma.user.findUnique({ where: { email } });
  const ok = Boolean(user && (user.role === "manager" || user.role === "admin") && !user.deletedAt && verifyPassword(password, user.passwordHash));
  if (!ok || !user) {
    await prisma.auditLog.create({
      data: { actor: user?.id ?? "00000000-0000-0000-0000-000000000000", action: "staff.login_failed", entity: `email:${email}` },
    });
    return { email, error: "Wrong email or password." };
  }
  await prisma.auditLog.create({ data: { actor: user.id, action: "staff.login", entity: `user:${user.id}` } });
  await startSession({ sub: user.id, demo: false, role: "manager" });
  redirect("/manage");
}

/** View-only manager demo (the seeded Estate Manager). */
export async function startManagerDemoAction() {
  if (!hasDatabase()) redirect("/manage/signin");
  const user = await getPrisma().user.findUnique({
    where: { email: (process.env.MANAGER_DEMO_EMAIL || "manager@demo.local").toLowerCase() },
    select: { id: true, role: true },
  });
  if (!user || user.role !== "manager") redirect("/manage/signin");
  await startSession({ sub: user.id, demo: true, role: "manager" });
  redirect("/manage");
}
