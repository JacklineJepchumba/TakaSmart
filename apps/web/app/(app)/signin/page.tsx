import { redirect } from "next/navigation";
import { Leaf, Recycle, Trash2 } from "lucide-react";
import { brand } from "../../../../../config/brand";
import { hasDatabase } from "@takasmart/db";
import { getSession, HOME_FOR } from "@/lib/session";
import { SignInForm } from "./SignInForm";

export const dynamic = "force-dynamic";
export const metadata = { title: `Sign in · ${brand.name}` };

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ deleted?: string; scan?: string }> }) {
  const { deleted, scan } = await searchParams;
  const session = await getSession();
  if (session) redirect(HOME_FOR[session.role]);

  return (
    <main className="flex min-h-dvh flex-col px-6 pb-10 pt-12">
      <div className="flex flex-col items-center text-center">
        <div className="rings flex size-24 items-center justify-center rounded-[28px] bg-brand-700 shadow-lg shadow-brand-700/30">
          <Recycle className="size-11 text-white" strokeWidth={2.2} />
        </div>
        <h1 className="mt-5 text-2xl font-extrabold text-brand-700">{brand.name}</h1>
        <p className="mt-2 max-w-[280px] text-sm text-muted">{brand.tagline}</p>
        <div className="mt-4 flex gap-2">
          <span className="flex size-8 items-center justify-center rounded-full bg-stream-green-soft">
            <Leaf className="size-4 text-stream-green" />
          </span>
          <span className="flex size-8 items-center justify-center rounded-full bg-stream-blue-soft">
            <Recycle className="size-4 text-stream-blue" />
          </span>
          <span className="flex size-8 items-center justify-center rounded-full bg-stream-black-soft">
            <Trash2 className="size-4 text-stream-black" />
          </span>
        </div>
      </div>

      {scan && (
        <p className="mt-6 rounded-2xl bg-accent-100 p-3 text-center text-sm text-accent-600">
          {scan === "invalid"
            ? "That QR code isn't a TakaSmart liner we know. Sign in, or try the demo."
            : `You scanned liner ${scan}. Sign in to ask Taka what goes where, or try the demo.`}
        </p>
      )}
      {deleted && (
        <p className="mt-6 rounded-2xl bg-brand-50 p-3 text-center text-sm text-brand-800">
          Your data has been deleted. Thank you for composting with us.
        </p>
      )}
      <section className="mt-8 rounded-3xl bg-white/60 p-5 ring-1 ring-line">
        <h2 className="text-lg font-bold">Sign in</h2>
        <p className="mb-4 mt-1 text-xs text-muted">Use the phone number your estate registered. We&apos;ll text you a code.</p>
        <SignInForm collectorDemo={hasDatabase()} />
      </section>

      <p className="mt-auto pt-8 text-center text-[11px] text-muted">
        Pilot app · sorting rules are an unofficial draft pending TakaTaka review
      </p>
    </main>
  );
}
