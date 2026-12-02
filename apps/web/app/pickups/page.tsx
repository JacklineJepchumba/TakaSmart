import Link from "next/link";
import { CalendarDays, ChevronRight, MapPin, TriangleAlert } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { StreamIcon } from "@/components/StreamIcon";
import { streamMeta } from "@/lib/streams";
import { DemoBanner } from "@/components/DemoBanner";
import { getResidentData } from "@/lib/data";
import { formatDate, formatKg, nextPickup, verifiedGrams } from "@/lib/format";
import { getLang } from "@/lib/lang";
import { STREAM_TEXT, t } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export default async function PickupsPage() {
  const [{ resident, pickups, isDemo }, lang] = await Promise.all([getResidentData(), getLang()]);
  const next = nextPickup(resident, new Date(), lang);
  const warnings = pickups.filter((p) => p.contaminated).length;

  return (
    <>
    {isDemo && <DemoBanner lang={lang} />}
    <main className="px-5 pb-36 pt-3">
      <PageHeader title={t(lang, "pickups.title")} />

      {/* Next pickup: the inspo's "Pickup Address" block */}
      <section className="mt-3 rounded-3xl bg-white p-4 ring-1 ring-line">
        <div className="flex items-center justify-between">
          <p className="text-sm font-bold">{t(lang, "pickups.next")}</p>
          <span className="rounded-full bg-accent-100 px-2.5 py-1 text-[11px] font-semibold text-accent-600">
            {next.daysAway === 0 ? t(lang, "day.today") : next.daysAway === 1 ? t(lang, "day.inOneDay") : t(lang, "day.inDays", { n: next.daysAway })}
          </span>
        </div>
        <div className="mt-3 flex items-start gap-2.5">
          <CalendarDays className="mt-0.5 size-4 shrink-0 text-brand-600" />
          <p className="text-sm">
            <span className="font-semibold">{next.label}, {next.dateText}</span> {t(lang, "pickups.from", { time: next.time })}
          </p>
        </div>
        <div className="mt-2 flex items-start gap-2.5">
          <MapPin className="mt-0.5 size-4 shrink-0 text-accent-500" />
          <p className="text-sm text-muted">{resident.address}</p>
        </div>
        <p className="mt-3 rounded-xl bg-brand-50 px-3 py-2 text-xs text-brand-800">
          {t(lang, "pickups.putOut", { time: next.time, qr: resident.linerQr })}
        </p>
      </section>

      {/* Summary */}
      <section className="mt-4 grid grid-cols-3 gap-2">
        {[
          { label: t(lang, "pickups.count"), value: String(pickups.length) },
          { label: t(lang, "pickups.verified"), value: formatKg(verifiedGrams(pickups)) },
          { label: t(lang, "pickups.warnings"), value: String(warnings) },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl bg-white p-3 text-center ring-1 ring-line">
            <p className="text-lg font-extrabold text-brand-700">{s.value}</p>
            <p className="text-[11px] text-muted">{s.label}</p>
          </div>
        ))}
      </section>

      <h2 className="mt-6 text-base font-bold">{t(lang, "pickups.history")}</h2>
      {pickups.length === 0 && (
        <p className="mt-3 rounded-2xl bg-white p-4 text-sm text-muted ring-1 ring-line">
          {t(lang, "pickups.none", { date: `${next.label}, ${next.dateText}` })}
        </p>
      )}
      <ul className="mt-3 space-y-3">
        {pickups.map((p) => {
          const m = streamMeta[p.stream];
          return (
            <li key={p.id}>
              <Link href={`/pickups/${p.id}`} className="flex items-center gap-3 rounded-2xl bg-white p-3 ring-1 ring-line">
                <span className={`flex size-11 items-center justify-center rounded-xl ${m.soft}`}>
                  <StreamIcon stream={p.stream} className={`size-5 ${m.text}`} />
                </span>
                <div className="flex-1">
                  <p className="text-sm font-semibold">{formatDate(p.collectedAt, { weekday: "short", day: "numeric", month: "short" }, lang)}</p>
                  <p className="text-xs text-muted">
                    {t(lang, "pickups.liner", { name: STREAM_TEXT[lang][p.stream].name })} · {p.collector}
                  </p>
                </div>
                <div className="text-right">
                  <p className={`text-sm font-bold ${p.contaminated ? "text-muted line-through" : "text-brand-700"}`}>{formatKg(p.weightG)}</p>
                  {p.contaminated ? (
                    <p className="flex items-center justify-end gap-1 text-[11px] font-semibold text-stream-hazardous">
                      <TriangleAlert className="size-3" /> {t(lang, "pickups.warning")}
                    </p>
                  ) : (
                    <p className="text-[11px] font-semibold text-stream-green">{t(lang, "detail.verified")}</p>
                  )}
                </div>
                <ChevronRight className="size-4 text-muted" />
              </Link>
            </li>
          );
        })}
      </ul>
    </main>
    </>
  );
}
