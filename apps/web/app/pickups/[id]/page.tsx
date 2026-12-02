import { notFound } from "next/navigation";
import Link from "next/link";
import { Camera, CircleCheck, Sparkles, TriangleAlert } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { StreamIcon } from "@/components/StreamIcon";
import { streamMeta } from "@/lib/streams";
import { getPickupById } from "@/lib/data";
import { formatDate, formatKg } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function PickupDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = await getPickupById(id);
  if (!p) notFound();
  const m = streamMeta[p.stream];

  const rows = [
    { label: "Liner", value: `${p.linerQr}` },
    { label: "Weight", value: formatKg(p.weightG) },
    { label: "Collector", value: p.collector },
    { label: "Time", value: formatDate(p.collectedAt, { hour: "2-digit", minute: "2-digit" }) },
  ];

  return (
    <main className="px-5 pb-36 pt-3">
      <PageHeader title="Pickup Details" back="/pickups" />

      <p className="mt-4 text-sm font-bold">Pickup date</p>
      <p className="text-sm text-muted">{formatDate(p.collectedAt)}</p>

      <section className="mt-4 rounded-3xl bg-white p-4 ring-1 ring-line">
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted">Liner type</p>
          <span className={`inline-flex items-center gap-1.5 rounded-full ${m.bg} px-3 py-1 text-xs font-semibold text-white`}>
            <StreamIcon stream={p.stream} className="size-3.5" /> {m.name}
          </span>
        </div>
        <dl className="mt-3 space-y-3">
          {rows.map((r) => (
            <div key={r.label} className="flex justify-between text-sm">
              <dt className="text-muted">{r.label}</dt>
              <dd className="font-medium">{r.value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-4 border-t border-dashed border-line pt-3">
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted">Status</p>
            {p.contaminated ? (
              <span className="flex items-center gap-1 text-sm font-bold text-stream-hazardous">
                <TriangleAlert className="size-4" /> Sorting warning
              </span>
            ) : (
              <span className="flex items-center gap-1 text-sm font-bold text-stream-green">
                <CircleCheck className="size-4" /> Verified
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-muted">
            {p.contaminated
              ? "This liner's weight doesn't count toward credits. Warnings never cost you money."
              : `${formatKg(p.weightG)} counts toward your share of the next credit run.`}
          </p>
        </div>
      </section>

      {p.contaminated && p.contaminationNote && (
        <section className="mt-4 rounded-2xl bg-stream-hazardous-soft p-4">
          <p className="text-sm font-bold text-stream-hazardous">What the collector found</p>
          <p className="mt-1 text-sm text-ink">{p.contaminationNote}</p>
          <Link
            href={`/assistant?q=${encodeURIComponent("Where do plastic bags go?")}`}
            className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-brand-700"
          >
            <Sparkles className="size-3.5" /> Ask Taka how to sort it
          </Link>
        </section>
      )}

      <p className="mt-5 text-sm font-bold">Photo proof</p>
      {p.photoId ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`/api/photos/${p.photoId}`}
            alt="Photo of the liner contents taken by the collector"
            className="mt-2 aspect-[4/3] w-full rounded-3xl object-cover ring-1 ring-line"
          />
          <p className="mt-1.5 text-[11px] text-muted">Photos are deleted 30 days after the pickup.</p>
        </>
      ) : (
        <div className="rings mt-2 flex aspect-[4/3] flex-col items-center justify-center gap-2 rounded-3xl bg-brand-200 text-brand-800">
          <Camera className="size-8" />
          <p className="text-xs font-medium">No photo for this pickup</p>
          <p className="text-[10px] text-brand-700">Collector photos are kept for 30 days</p>
        </div>
      )}
    </main>
  );
}
