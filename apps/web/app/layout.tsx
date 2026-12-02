import type { Metadata, Viewport } from "next";
import { brand } from "../../../config/brand";
import { BottomNav } from "@/components/BottomNav";
import { getLang } from "@/lib/lang";
import { t } from "@/lib/i18n";
import "./globals.css";

export const metadata: Metadata = {
  title: brand.name,
  description: brand.tagline,
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#1a5f50",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  const nav = {
    home: t(lang, "nav.home"),
    pickups: t(lang, "nav.pickups"),
    ask: t(lang, "nav.ask"),
    guide: t(lang, "nav.guide"),
    profile: t(lang, "nav.profile"),
  };
  return (
    <html lang={lang}>
      <body className="font-sans antialiased">
        {/* Phone-width column; on desktop it sits centred on the mint background. */}
        <div className="relative mx-auto min-h-dvh max-w-[440px] bg-canvas shadow-[0_0_60px_-20px_rgb(15_58_50/0.35)]">
          {children}
        </div>
        <BottomNav labels={nav} />
      </body>
    </html>
  );
}
