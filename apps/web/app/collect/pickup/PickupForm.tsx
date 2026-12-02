"use client";

import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { Minus, Plus, TriangleAlert } from "lucide-react";
import { CONTAMINATION_NOTES, parseWeightKg } from "@takasmart/core";
import { recordPickupAction, type PickupFormState } from "../actions";
import { PhotoPicker } from "./PhotoPicker";
import { enqueue, fileToDataUrl } from "@/lib/offline-queue";

const STEP = 0.1;

function SaveButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={disabled || pending}
      className="h-14 w-full rounded-2xl bg-brand-700 text-base font-bold text-white shadow-lg shadow-brand-700/30 disabled:opacity-50"
    >
      {pending ? "Saving…" : "Save pickup"}
    </button>
  );
}

export function PickupForm({ linerCode }: { linerCode: string }) {
  const [state, action] = useActionState<PickupFormState, FormData>(recordPickupAction, {});
  // One id per form: a retry or double tap sends the same id, so the server saves the pickup once.
  const [clientEventId] = useState(() => crypto.randomUUID());
  const [weight, setWeight] = useState("");
  const [contaminated, setContaminated] = useState(false);
  const [note, setNote] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);

  // No signal when saving: keep the pickup on the phone instead of failing.
  async function saveOffline(e: React.FormEvent<HTMLFormElement>) {
    if (navigator.onLine) return; // normal online save through the server action
    e.preventDefault();
    if (grams === null) return;
    enqueue({
      clientEventId,
      linerCode,
      weightKg: weight,
      contaminated,
      note: contaminated ? note.trim() : "",
      collectedAt: new Date().toISOString(),
      photo: photo ? await fileToDataUrl(photo) : null,
    });
    window.location.assign("/collect/offline");
  }

  const grams = parseWeightKg(weight);
  const bump = (d: number) => {
    const current = Number(weight.replace(",", ".")) || 0;
    const next = Math.max(0, Math.round((current + d) * 10) / 10);
    setWeight(next ? next.toFixed(1) : "");
  };

  return (
    <form action={action} onSubmit={saveOffline} encType="multipart/form-data" className="space-y-5">
      <input type="hidden" name="linerCode" value={linerCode} />
      <input type="hidden" name="clientEventId" value={clientEventId} />

      <section className="rounded-3xl bg-white p-4 ring-1 ring-line">
        <label htmlFor="weightKg" className="text-sm font-bold">
          Weight of the green liner
        </label>
        <div className="mt-3 flex items-center gap-3">
          <button
            type="button"
            onClick={() => bump(-STEP)}
            aria-label="Less 0.1 kg"
            className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-700 active:bg-brand-100"
          >
            <Minus className="size-6" />
          </button>
          <div className="relative flex-1">
            <input
              id="weightKg"
              name="weightKg"
              inputMode="decimal"
              autoComplete="off"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              placeholder="0.0"
              className="h-16 w-full rounded-2xl bg-canvas pr-12 text-center text-3xl font-extrabold outline-none ring-1 ring-line focus:ring-brand-500"
            />
            <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted">kg</span>
          </div>
          <button
            type="button"
            onClick={() => bump(STEP)}
            aria-label="Add 0.1 kg"
            className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-700 active:bg-brand-100"
          >
            <Plus className="size-6" />
          </button>
        </div>
        {weight && grams === null && (
          <p className="mt-2 text-xs font-medium text-stream-hazardous">Enter a weight between 0.1 and 50 kg.</p>
        )}
      </section>

      <section className={`rounded-3xl p-4 ring-1 ${contaminated ? "bg-stream-hazardous-soft ring-stream-hazardous/30" : "bg-white ring-line"}`}>
        <label className="flex cursor-pointer items-center justify-between gap-3">
          <span className="flex items-center gap-2 text-sm font-bold">
            <TriangleAlert className={`size-5 ${contaminated ? "text-stream-hazardous" : "text-muted"}`} />
            Wrong items in the liner?
          </span>
          <input
            type="checkbox"
            name="contaminated"
            checked={contaminated}
            onChange={(e) => setContaminated(e.target.checked)}
            className="peer sr-only"
          />
          <span className="relative h-8 w-14 shrink-0 rounded-full bg-line transition peer-checked:bg-stream-hazardous after:absolute after:left-1 after:top-1 after:size-6 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-6" />
        </label>
        {contaminated && (
          <div className="mt-4 space-y-3">
            <p className="text-xs text-ink">Tap what you found. The resident gets a friendly tip; credits are never cut.</p>
            <div className="flex flex-wrap gap-2">
              {CONTAMINATION_NOTES.map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setNote(n)}
                  className={`rounded-full px-3 py-2 text-xs font-semibold ${
                    note === n ? "bg-stream-hazardous text-white" : "bg-white text-ink ring-1 ring-line"
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
            <textarea
              name="note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={300}
              rows={2}
              placeholder="Or describe it"
              className="w-full rounded-2xl bg-white p-3 text-sm outline-none ring-1 ring-line focus:ring-brand-500"
            />
          </div>
        )}
      </section>

      <PhotoPicker onChange={setPhoto} />

      {state.error && (
        <p role="alert" className="rounded-2xl bg-stream-hazardous-soft p-3 text-sm font-medium text-stream-hazardous">
          {state.error}
        </p>
      )}
      <SaveButton disabled={grams === null || (contaminated && !note.trim())} />
    </form>
  );
}
