"use client";

import { useRef, useState } from "react";
import { Camera, X } from "lucide-react";

const MAX_SIDE = 1024;
const QUALITY = 0.7;

/** Shrinks a camera photo to at most 1024 px as a JPEG (~100-200 KB) before upload. */
export async function shrinkPhoto(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not read the photo"))), "image/jpeg", QUALITY),
  );
  return new File([blob], "pickup.jpg", { type: "image/jpeg" });
}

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
