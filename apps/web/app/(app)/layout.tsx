import { BottomNav } from "@/components/BottomNav";
import { getLang } from "@/lib/lang";
import { t } from "@/lib/i18n";

/** Resident, collector and sign-in screens: a phone-width column, centred on desktop. */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  const nav = {
    home: t(lang, "nav.home"),
    pickups: t(lang, "nav.pickups"),
    ask: t(lang, "nav.ask"),
    guide: t(lang, "nav.guide"),
    profile: t(lang, "nav.profile"),
  };
  return (
    <>
      <div className="relative mx-auto min-h-dvh max-w-[440px] bg-canvas shadow-[0_0_60px_-20px_rgb(15_58_50/0.35)]">
        {children}
      </div>
      <BottomNav labels={nav} />
    </>
  );
}
