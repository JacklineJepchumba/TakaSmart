import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { getAccount } from "@/lib/account";
import { getLang } from "@/lib/lang";
import { acceptPrivacyAction, declinePrivacyAction } from "../profile/actions";
import { LangSwitch } from "../profile/LangSwitch";

export const dynamic = "force-dynamic";
export const metadata = { title: "Welcome · TakaSmart" };

const TEXT = {
  en: {
    title: "Welcome to TakaSmart",
    intro: "Before you start, here is what we keep and why.",
    points: [
      "Your phone number, estate, unit and language, so we can sign you in and send reminders.",
      "Your pickups: weight, date and any sorting warning. Warnings never cost money.",
      "Collector photos of the liner contents, deleted after 30 days.",
      "Messages: reminders, thank-you notes and sorting tips. You can turn them off at any time.",
      "You can ask us to delete your data from Profile. Anonymous weights stay in estate totals.",
    ],
    reminders: "Send me collection reminders",
    agree: "I agree, continue",
    decline: "No thanks, sign out",
    note: "Notice version 2026-12-v1 · simulated messages until SMS is connected",
  },
  sw: {
    title: "Karibu TakaSmart",
    intro: "Kabla hujaanza, hiki ndicho tunachohifadhi na kwa nini.",
    points: [
      "Nambari yako ya simu, mtaa, nyumba na lugha, ili tukuingize na kukutumia vikumbusho.",
      "Ukusanyaji wako: uzito, tarehe na onyo lolote la upangaji. Maonyo hayakugharimu pesa.",
      "Picha za mkusanyaji za vitu vilivyomo kwenye mfuko, zinafutwa baada ya siku 30.",
      "Ujumbe: vikumbusho, shukrani na ushauri wa kupanga. Unaweza kuzima wakati wowote.",
      "Unaweza kuomba tufute data yako kwenye Wasifu. Uzito usio na jina unabaki kwenye jumla ya mtaa.",
    ],
    reminders: "Nitumie vikumbusho vya ukusanyaji",
    agree: "Nakubali, endelea",
    decline: "Hapana, toka",
    note: "Toleo la ilani 2026-12-v1 · ujumbe ni wa majaribio hadi SMS iunganishwe",
  },
};

export default async function WelcomePage() {
  const account = await getAccount();
  if (!account?.user || !account.consentNeeded) redirect("/");
  const lang = await getLang();
  const tx = TEXT[lang];
  return (
    <main className="px-6 pb-10 pt-8">
      <div className="flex justify-end">
        <LangSwitch lang={lang} />
      </div>
      <div className="mt-4 flex size-16 items-center justify-center rounded-3xl bg-brand-700">
        <ShieldCheck className="size-8 text-white" />
      </div>
      <h1 className="mt-4 text-2xl font-extrabold text-brand-700">{tx.title}</h1>
      <p className="mt-1 text-sm text-muted">{tx.intro}</p>
      <ul className="mt-5 space-y-3">
        {tx.points.map((p) => (
          <li key={p} className="flex gap-3 rounded-2xl bg-white p-3.5 text-sm ring-1 ring-line">
            <span className="mt-1.5 size-2 shrink-0 rounded-full bg-brand-500" />
            {p}
          </li>
        ))}
      </ul>
      <form action={acceptPrivacyAction} className="mt-6 space-y-3">
        <input type="hidden" name="lang" value={lang} />
        <label className="flex items-center gap-3 rounded-2xl bg-white p-4 text-sm font-semibold ring-1 ring-line">
          <input type="checkbox" name="reminders" defaultChecked className="size-5 accent-[var(--color-brand-700)]" />
          {tx.reminders}
        </label>
        <button type="submit" className="h-12 w-full rounded-2xl bg-brand-700 text-sm font-bold text-white">
          {tx.agree}
        </button>
      </form>
      <form action={declinePrivacyAction} className="mt-2">
        <button type="submit" className="h-12 w-full rounded-2xl text-sm font-semibold text-muted">
          {tx.decline}
        </button>
      </form>
      <p className="mt-4 text-center text-[11px] text-muted">{tx.note}</p>
    </main>
  );
}
