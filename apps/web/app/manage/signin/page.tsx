import Link from "next/link";
import { redirect } from "next/navigation";
import { LayoutDashboard } from "lucide-react";
import { hasDatabase } from "@takasmart/db";
import { getSession, HOME_FOR } from "@/lib/session";
import { StaffSignInForm } from "./SignInForm";
import { startManagerDemoAction } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Staff sign-in · TakaSmart" };

export default async function StaffSignInPage() {
  const session = await getSession();
  if (session) redirect(HOME_FOR[session.role]);
  return (
    <main className="flex min-h-dvh items-center justify-center bg-brand-100 px-4">
      <div className="w-full max-w-sm rounded-3xl bg-canvas p-6 shadow-xl ring-1 ring-line">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-brand-700">
          <LayoutDashboard className="size-6 text-white" />
        </span>
        <h1 className="mt-4 text-xl font-extrabold text-brand-700">Estate manager sign-in</h1>
        <p className="mb-5 mt-1 text-xs text-muted">For estate managers and TakaSmart staff.</p>
        <StaffSignInForm />
        {hasDatabase() && (
          <form action={startManagerDemoAction} className="mt-4">
            <button type="submit" className="h-11 w-full rounded-xl bg-white text-sm font-semibold text-brand-700 ring-1 ring-brand-200">
              Try the manager demo (view-only)
            </button>
          </form>
        )}
        <p className="mt-5 text-center text-xs text-muted">
          Resident or collector? <Link href="/signin" className="font-semibold text-brand-700 underline">Sign in with your phone</Link>
        </p>
      </div>
    </main>
  );
}
