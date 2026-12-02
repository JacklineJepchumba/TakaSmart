import { LogOut, User } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { DemoBanner } from "@/components/DemoBanner";
import { getResidentData } from "@/lib/data";
import { signOutAction } from "../signin/actions";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const { resident, isDemo } = await getResidentData();
  return (
    <>
      {isDemo && <DemoBanner />}
      <main className="px-5 pb-36 pt-3">
        <PageHeader title="Profile" back="/" />
        <div className="mt-6 flex flex-col items-center text-center">
          <span className="flex size-20 items-center justify-center rounded-full bg-brand-100">
            <User className="size-9 text-brand-700" />
          </span>
          <p className="mt-3 text-lg font-bold">{resident.firstName}</p>
          <p className="text-sm text-muted">{resident.address}</p>
          {isDemo && (
            <span className="mt-2 rounded-full bg-accent-100 px-3 py-1 text-[11px] font-semibold text-accent-600">
              Demo account
            </span>
          )}
          <p className="mt-6 rounded-2xl bg-white px-4 py-3 text-sm text-muted ring-1 ring-line">
            Rewards, language (EN/SW) and consent settings are coming in the next version.
          </p>
          <form action={signOutAction} className="mt-6 w-full">
            <button
              type="submit"
              className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-white text-sm font-semibold text-stream-hazardous ring-1 ring-line"
            >
              <LogOut className="size-4" /> {isDemo ? "Leave the demo" : "Sign out"}
            </button>
          </form>
        </div>
      </main>
    </>
  );
}
