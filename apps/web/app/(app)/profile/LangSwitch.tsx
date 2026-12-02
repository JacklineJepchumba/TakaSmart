"use client";

import { useTransition } from "react";
import { setLanguageAction } from "./actions";
import type { Lang } from "@/lib/i18n";

/** English / Kiswahili toggle. Saves to the account for real residents, and to a cookie for everyone. */
export function LangSwitch({ lang }: { lang: Lang }) {
  const [pending, start] = useTransition();
  return (
    <div role="group" aria-label="Language / Lugha" className={`inline-flex rounded-xl bg-brand-50 p-1 ${pending ? "opacity-60" : ""}`}>
      {(["en", "sw"] as const).map((l) => (
        <button
          key={l}
          type="button"
          aria-pressed={lang === l}
          onClick={() => start(() => setLanguageAction(l))}
          className={`h-9 rounded-lg px-3 text-xs font-bold ${lang === l ? "bg-brand-700 text-white" : "text-brand-700"}`}
        >
          {l === "en" ? "English" : "Kiswahili"}
        </button>
      ))}
    </div>
  );
}
