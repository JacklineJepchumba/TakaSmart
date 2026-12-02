import "server-only";
import { cookies } from "next/headers";
import type { Lang } from "./i18n";

export const LANG_COOKIE = "ts_lang";

/** The resident's language: set at sign-in from their account, or chosen in Profile (also in the demo). */
export async function getLang(): Promise<Lang> {
  return (await cookies()).get(LANG_COOKIE)?.value === "sw" ? "sw" : "en";
}

export async function setLangCookie(lang: Lang) {
  (await cookies()).set(LANG_COOKIE, lang, { path: "/", sameSite: "lax", maxAge: 60 * 60 * 24 * 365 });
}
