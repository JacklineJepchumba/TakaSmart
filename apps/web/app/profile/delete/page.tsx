import { redirect } from "next/navigation";
import { TriangleAlert } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { getAccount } from "@/lib/account";
import { getLang } from "@/lib/lang";
import { deleteMyDataAction } from "../actions";

export const dynamic = "force-dynamic";

const TEXT = {
  en: {
    title: "Delete my data",
    what: "This permanently erases your name, phone number, messages and settings, and signs you out. You won't be able to sign in with this number again unless your estate adds you back.",
    keep: "Your household's pickup weights stay in the estate totals without your name, and your credit history is kept for the accounts but no longer linked to you. Unused credits are lost.",
    type: "Type DELETE to confirm",
    button: "Delete my data",
    wrong: "Type DELETE exactly to confirm.",
    word: "DELETE",
  },
  sw: {
    title: "Futa data yangu",
    what: "Hii itafuta kabisa jina lako, nambari ya simu, ujumbe na mipangilio, na kukutoa. Hutaweza kuingia tena kwa nambari hii isipokuwa mtaa wako ukuongeze upya.",
    keep: "Uzito wa ukusanyaji wa kaya yako unabaki kwenye jumla ya mtaa bila jina lako, na historia ya mikopo inahifadhiwa kwa hesabu lakini haihusishwi nawe tena. Mikopo isiyotumika inapotea.",
    type: "Andika FUTA kuthibitisha",
    button: "Futa data yangu",
    wrong: "Andika FUTA kuthibitisha.",
    word: "FUTA",
  },
};

export default async function DeletePage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const [{ error }, account, lang] = await Promise.all([searchParams, getAccount(), getLang()]);
  if (!account?.user) redirect("/profile");
  const tx = TEXT[lang];
  return (
    <main className="px-5 pb-36 pt-3">
      <PageHeader title={tx.title} back="/profile" />
      <section className="mt-4 space-y-3 rounded-3xl bg-stream-hazardous-soft p-5">
        <TriangleAlert className="size-8 text-stream-hazardous" />
        <p className="text-sm">{tx.what}</p>
        <p className="text-sm text-muted">{tx.keep}</p>
      </section>
      <form action={deleteMyDataAction} className="mt-5 space-y-3">
        <label htmlFor="confirm" className="text-sm font-semibold">
          {tx.type}
        </label>
        <input
          id="confirm"
          name="confirm"
          autoComplete="off"
          placeholder={tx.word}
          className="h-12 w-full rounded-2xl bg-white px-4 text-base font-bold tracking-widest outline-none ring-1 ring-line focus:ring-stream-hazardous"
        />
        {error && <p className="text-xs font-medium text-stream-hazardous">{tx.wrong}</p>}
        <button type="submit" className="h-12 w-full rounded-2xl bg-stream-hazardous text-sm font-bold text-white">
          {tx.button}
        </button>
      </form>
    </main>
  );
}
