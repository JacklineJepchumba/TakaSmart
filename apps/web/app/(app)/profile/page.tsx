import Link from "next/link";
import { ChevronRight, Coins, LogOut, ShieldCheck, Trash2, User } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { DemoBanner } from "@/components/DemoBanner";
import { getResidentData } from "@/lib/data";
import { getAccount } from "@/lib/account";
import { getLang } from "@/lib/lang";
import { t } from "@/lib/i18n";
import { formatKes } from "@/lib/format";
import { signOutAction } from "../signin/actions";
import { setMessagesAction, setRemindersAction } from "./actions";
import { LangSwitch } from "./LangSwitch";
import { Toggle } from "./Toggle";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const [{ resident, isDemo }, account, lang] = await Promise.all([getResidentData(), getAccount(), getLang()]);
  const user = account?.user ?? null;
  const canEdit = Boolean(user);

  return (
    <>
      {isDemo && <DemoBanner lang={lang} />}
      <main className="px-5 pb-36 pt-3">
        <PageHeader title={t(lang, "profile.title")} back="/" />
        <div className="mt-4 flex flex-col items-center text-center">
          <span className="flex size-20 items-center justify-center rounded-full bg-brand-100">
            <User className="size-9 text-brand-700" />
          </span>
          <p className="mt-3 text-lg font-bold">{resident.firstName}</p>
          <p className="text-sm text-muted">{resident.address}</p>
          {user?.phone && <p className="text-xs text-muted">{user.phone}</p>}
          {isDemo && (
            <span className="mt-2 rounded-full bg-accent-100 px-3 py-1 text-[11px] font-semibold text-accent-600">
              {t(lang, "profile.demo")}
            </span>
          )}
        </div>

        <Link href="/credits" className="mt-6 flex items-center gap-3 rounded-2xl bg-white p-4 ring-1 ring-line">
          <span className="flex size-10 items-center justify-center rounded-xl bg-accent-100">
            <Coins className="size-5 text-accent-600" />
          </span>
          <div className="flex-1">
            <p className="text-sm font-semibold">{t(lang, "profile.credits")}</p>
            <p className="text-xs text-muted">{formatKes(resident.balanceCents)}</p>
          </div>
          <ChevronRight className="size-4 text-muted" />
        </Link>

        <h2 className="mt-6 text-sm font-bold text-muted">{t(lang, "profile.settings")}</h2>
        <section className="mt-2 divide-y divide-line rounded-2xl bg-white px-4 ring-1 ring-line">
          <div className="flex items-center justify-between gap-3 py-3">
            <p className="text-sm font-semibold">{t(lang, "profile.language")}</p>
            <LangSwitch lang={lang} />
          </div>
          <Toggle
            on={user ? user.remindersEnabled && account!.messagesOn : true}
            label={t(lang, "profile.reminders")}
            help={t(lang, "profile.remindersHelp")}
            action={setRemindersAction}
            disabled={!canEdit || !account!.messagesOn}
          />
          <Toggle
            on={account?.messagesOn ?? true}
            label={t(lang, "profile.messages")}
            help={t(lang, "profile.messagesHelp")}
            action={setMessagesAction}
            disabled={!canEdit}
          />
        </section>
        {!canEdit && <p className="mt-2 text-xs text-muted">{t(lang, "profile.demoNote")}</p>}

        <h2 className="mt-6 text-sm font-bold text-muted">{t(lang, "profile.privacy")}</h2>
        <section className="mt-2 rounded-2xl bg-white p-4 ring-1 ring-line">
          <p className="flex gap-2 text-xs text-muted">
            <ShieldCheck className="size-4 shrink-0 text-brand-600" /> {t(lang, "profile.privacyHelp")}
          </p>
          {canEdit && (
            <Link href="/profile/delete" className="mt-3 flex items-center gap-2 text-sm font-semibold text-stream-hazardous">
              <Trash2 className="size-4" /> {t(lang, "profile.delete")}
            </Link>
          )}
        </section>

        <form action={signOutAction} className="mt-6">
          <button
            type="submit"
            className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-white text-sm font-semibold text-stream-hazardous ring-1 ring-line"
          >
            <LogOut className="size-4" /> {isDemo ? t(lang, "profile.leaveDemo") : t(lang, "profile.signOut")}
          </button>
        </form>
      </main>
    </>
  );
}
