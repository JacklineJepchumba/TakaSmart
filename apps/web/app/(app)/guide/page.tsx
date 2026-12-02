import { PageHeader } from "@/components/PageHeader";
import { StreamIcon } from "@/components/StreamIcon";
import { STREAMS, streamMeta } from "@/lib/streams";
import { getRules } from "@/lib/rules";
import { getLang } from "@/lib/lang";
import { STREAM_TEXT, t } from "@/lib/i18n";
import { brand } from "../../../../../config/brand";

export const dynamic = "force-dynamic";

export default async function GuidePage() {
  const [lang, rules] = await Promise.all([getLang(), getRules()]);
  return (
    <main className="px-5 pb-36 pt-3">
      <PageHeader title={t(lang, "guide.title")} back="/" />
      <p className="mt-2 rounded-xl bg-accent-100 px-3 py-2 text-xs font-medium text-accent-600">
        {brand.unofficialRulesLabel[lang]}
      </p>
      {STREAMS.map((s) => {
        const m = streamMeta[s];
        const text = STREAM_TEXT[lang][s];
        return (
          <section key={s} id={s} className="mt-5 scroll-mt-4">
            <div className="flex items-center gap-2">
              <span className={`flex size-8 items-center justify-center rounded-lg ${m.bg}`}>
                <StreamIcon stream={s} className="size-4 text-white" />
              </span>
              <h2 className="text-base font-bold">
                {text.name} <span className="font-normal text-muted">· {text.blurb}</span>
              </h2>
            </div>
            <ul className="mt-2 divide-y divide-line rounded-2xl bg-white ring-1 ring-line">
              {rules
                .filter((r) => r.stream === s)
                .map((r) => (
                  <li key={r.nameEn} className="px-4 py-2.5">
                    <p className="text-sm font-semibold">
                      {lang === "sw" ? r.nameSw : r.nameEn}
                      <span className="font-normal text-muted"> · {lang === "sw" ? r.nameEn : r.nameSw}</span>
                    </p>
                    {/* Swahili reasons are still to be written (open item); fall back to English. */}
                    <p className="text-xs text-muted">{(lang === "sw" && r.reasonSw) || r.reasonEn}</p>
                  </li>
                ))}
            </ul>
          </section>
        );
      })}
    </main>
  );
}
