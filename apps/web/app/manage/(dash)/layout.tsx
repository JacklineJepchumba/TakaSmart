import { getManager } from "@/lib/manager";
import { ManageNav } from "./ManageNav";
import { signOutAction } from "@/app/(app)/signin/actions";
import { LogOut } from "lucide-react";

/** Wide staff layout: top bar with sections, estate name and sign out. */
export default async function ManageLayout({ children }: { children: React.ReactNode }) {
  const manager = await getManager();
  return (
    <div className="min-h-dvh bg-canvas">
      {manager.isDemo && (
        <p className="bg-accent-400 px-4 py-1.5 text-center text-xs font-semibold text-ink">
          Manager demo · view-only: buttons that change data are switched off
        </p>
      )}
      <header className="sticky top-0 z-20 border-b border-line bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="rings flex size-9 items-center justify-center rounded-xl bg-brand-700 text-sm font-extrabold text-white">T</span>
            <div className="leading-tight">
              <p className="text-sm font-extrabold text-brand-700">TakaSmart</p>
              <p className="text-[11px] text-muted">{manager.name}</p>
            </div>
          </div>
          <ManageNav />
          <form action={signOutAction} className="ml-auto">
            <button type="submit" className="flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-muted hover:bg-brand-50">
              <LogOut className="size-4" /> Sign out
            </button>
          </form>
        </div>
      </header>
      <div className="mx-auto max-w-6xl px-4 py-6">{children}</div>
    </div>
  );
}
