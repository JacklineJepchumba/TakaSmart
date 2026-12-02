import { PageHeader } from "@/components/PageHeader";
import { StreamIcon } from "@/components/StreamIcon";
import { STREAMS, rules, streamMeta } from "@/lib/streams";
import { brand } from "../../../../config/brand";

export default function GuidePage() {
  return (
    <main className="px-5 pb-36 pt-3">
      <PageHeader title="Sort Guide" back="/" />
      <p className="mt-2 rounded-xl bg-accent-100 px-3 py-2 text-xs font-medium text-accent-600">
        {brand.unofficialRulesLabel.en}
      </p>
      {STREAMS.map((s) => {
        const m = streamMeta[s];
        return (
          <section key={s} id={s} className="mt-5 scroll-mt-4">
            <div className="flex items-center gap-2">
              <span className={`flex size-8 items-center justify-center rounded-lg ${m.bg}`}>
                <StreamIcon stream={s} className="size-4 text-white" />
              </span>
              <h2 className="text-base font-bold">
                {m.name} <span className="font-normal text-muted">· {m.blurb}</span>
              </h2>
            </div>
            <ul className="mt-2 divide-y divide-line rounded-2xl bg-white ring-1 ring-line">
              {rules
                .filter((r) => r.stream === s)
                .map((r) => (
                  <li key={r.nameEn} className="px-4 py-2.5">
                    <p className="text-sm font-semibold">{r.nameEn}</p>
                    <p className="text-xs text-muted">{r.reasonEn}</p>
                  </li>
                ))}
            </ul>
          </section>
        );
      })}
    </main>
  );
}
