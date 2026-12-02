"use client";

import { useRef, useState } from "react";
import { Camera, X } from "lucide-react";

export { shrinkPhoto } from "@/lib/image";
import { shrinkPhoto } from "@/lib/image";

/**
 * Camera button for the pickup form. The resized photo replaces the input's file, so the
 * normal form submit uploads the small version.
 */
export function PhotoPicker({ name = "photo", onChange }: { name?: string; onChange?: (file: File | null) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handle(file: File | undefined) {
    setError(null);
    if (!file || !input.current) return;
    setBusy(true);
    try {
      const small = await shrinkPhoto(file);
      const dt = new DataTransfer();
      dt.items.add(small);
      input.current.files = dt.files;
      setPreview((old) => {
        if (old) URL.revokeObjectURL(old);
        return URL.createObjectURL(small);
      });
      onChange?.(small);
    } catch {
      input.current.value = "";
      setError("Couldn't use that photo. Try taking it again.");
      onChange?.(null);
    } finally {
      setBusy(false);
    }
  }

  function clear() {
    if (input.current) input.current.value = "";
    if (preview) URL.revokeObjectURL(preview);
    setPreview(null);
    onChange?.(null);
  }

  return (
    <section className="rounded-3xl bg-white p-4 ring-1 ring-line">
      <p className="text-sm font-bold">Photo of the liner contents</p>
      <p className="mt-0.5 text-xs text-muted">Optional. Photograph the waste only, never people. Deleted after 30 days.</p>
      <input
        ref={input}
        type="file"
        name={name}
        accept="image/jpeg,image/png,image/webp"
        capture="environment"
        className="hidden"
        onChange={(e) => handle(e.target.files?.[0])}
      />
      {preview ? (
        <div className="relative mt-3 overflow-hidden rounded-2xl">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt="Liner photo" className="aspect-[4/3] w-full object-cover" />
          <button
            type="button"
            onClick={clear}
            aria-label="Remove photo"
            className="absolute right-2 top-2 flex size-10 items-center justify-center rounded-full bg-ink/70 text-white"
          >
            <X className="size-5" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={busy}
          className="mt-3 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-brand-50 text-sm font-semibold text-brand-700 active:bg-brand-100 disabled:opacity-60"
        >
          <Camera className="size-5" /> {busy ? "Preparing photo…" : "Take photo"}
        </button>
      )}
      {error && <p className="mt-2 text-xs font-medium text-stream-hazardous">{error}</p>}
    </section>
  );
}
