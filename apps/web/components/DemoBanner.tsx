import { Sparkles } from "lucide-react";
import { signOutAction } from "@/app/(app)/signin/actions";
import { t, type Lang } from "@/lib/i18n";

/** Thin bar shown while someone is exploring the demo household. */
export function DemoBanner({ lang = "en" }: { lang?: Lang }) {
  return (
    <div className="flex items-center justify-between gap-3 bg-accent-100 px-5 py-2 text-xs">
      <span className="flex items-center gap-1.5 font-medium text-accent-600">
        <Sparkles className="size-3.5" /> {t(lang, "demo.banner")}
      </span>
      {/* A form, not a link: links get prefetched, which would end the demo by itself. */}
      <form action={signOutAction}>
        <button type="submit" className="font-semibold text-brand-700 underline underline-offset-2">
          {t(lang, "demo.signIn")}
        </button>
      </form>
    </div>
  );
}
