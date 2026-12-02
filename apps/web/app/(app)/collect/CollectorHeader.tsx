import Link from "next/link";
import { ChevronLeft, LogOut, Truck } from "lucide-react";
import { signOutAction } from "../signin/actions";

/** Top bar for collector screens: big touch targets, sign out always one tap away. */
export function CollectorHeader({
  title,
  subtitle,
  back,
  isDemo,
}: {
  title: string;
  subtitle?: string;
  back?: string;
  isDemo?: boolean;
}) {
  return (
    <header className="sticky top-0 z-20 bg-brand-700 text-white">
      {isDemo && (
        <p className="bg-accent-400 px-4 py-1 text-center text-[11px] font-semibold text-ink">
          Collector demo · pickups you record show on Demo Estate households
        </p>
      )}
      <div className="flex items-center gap-3 px-4 py-3">
        {back ? (
          <Link href={back} aria-label="Back" className="flex size-12 items-center justify-center rounded-2xl bg-white/10">
            <ChevronLeft className="size-6" />
          </Link>
        ) : (
          <span className="flex size-12 items-center justify-center rounded-2xl bg-white/10">
            <Truck className="size-6 text-accent-400" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-bold">{title}</h1>
          {subtitle && <p className="truncate text-xs text-brand-100">{subtitle}</p>}
        </div>
        <form action={signOutAction}>
          <button type="submit" aria-label="Sign out" className="flex size-12 items-center justify-center rounded-2xl bg-white/10">
            <LogOut className="size-5" />
          </button>
        </form>
      </div>
    </header>
  );
}
