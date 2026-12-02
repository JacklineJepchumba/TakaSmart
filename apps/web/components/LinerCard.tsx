import Link from "next/link";
import type { Stream } from "@takasmart/core";
import { streamMeta, countByStream } from "@/lib/streams";
import { STREAM_TEXT, t, type Lang } from "@/lib/i18n";
import { StreamIcon } from "./StreamIcon";

/** Liner category card, modelled on the inspo's Plastic / Metal / Glass cards. */
export function LinerCard({ stream, lang = "en" }: { stream: Stream; lang?: Lang }) {
  const m = streamMeta[stream];
  const text = STREAM_TEXT[lang][stream];
  return (
    <Link
      href={`/guide#${stream}`}
      className="w-[132px] shrink-0 overflow-hidden rounded-2xl bg-white shadow-[0_6px_20px_-10px_rgb(15_58_50/0.35)] ring-1 ring-line transition active:scale-[0.98]"
    >
      <div className={`rings ${m.bg} flex h-[92px] items-center justify-center`}>
        <span className="flex size-12 items-center justify-center rounded-full bg-white/95 shadow-sm">
          <StreamIcon stream={stream} className={`size-6 ${m.text}`} strokeWidth={2.2} />
        </span>
      </div>
      <div className="px-3 pb-3 pt-2">
        <div className="flex items-baseline justify-between gap-1">
          <p className="text-sm font-bold">{text.name}</p>
          <p className="text-[10px] text-muted">{t(lang, "home.items", { n: countByStream(stream) })}</p>
        </div>
        <p className={`mt-0.5 text-[11px] font-semibold ${stream === "black" ? "text-muted" : m.text}`}>{text.short}</p>
      </div>
    </Link>
  );
}
