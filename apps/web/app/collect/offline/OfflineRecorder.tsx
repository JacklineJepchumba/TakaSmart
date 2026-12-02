"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CloudOff, CloudUpload, RefreshCw, Trash2, TriangleAlert, Wifi } from "lucide-react";
import { CONTAMINATION_NOTES, normalizeLinerCode, parseWeightKg } from "@takasmart/core";
import {
  QUEUE_EVENT,
  enqueue,
  fileToDataUrl,
  readQueue,
  removeFromQueue,
  syncQueue,
  type QueuedPickup,
} from "@/lib/offline-queue";
import { PhotoPicker } from "../pickup/PhotoPicker";

function useOnline() {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  return online;
}

export function OfflineRecorder() {
  const online = useOnline();
  const [queue, setQueue] = useState<QueuedPickup[]>([]);
  const [code, setCode] = useState("");
  const [weight, setWeight] = useState("");
  const [contaminated, setContaminated] = useState(false);
  const [note, setNote] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoKey, setPhotoKey] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    const update = () => setQueue(readQueue());
    update();
    // Opened from a liner link with no signal: keep the code the collector already scanned.
    const fromUrl = new URLSearchParams(window.location.search).get("code");
    if (fromUrl) setCode(fromUrl.toUpperCase());
    window.addEventListener(QUEUE_EVENT, update);
    return () => window.removeEventListener(QUEUE_EVENT, update);
  }, []);

  const sync = useCallback(async () => {
    setSyncing(true);
    const s = await syncQueue();
    setSyncing(false);
    if (s.signedOut) setMessage("Your sign-in has expired. Sign in again, then sync.");
    else if (s.offline) setMessage("Still no signal. Pickups stay saved on this phone.");
    else if (s.synced || s.failed) {
      setMessage(`${s.synced} synced${s.failed ? `, ${s.failed} need fixing` : ""}.`);
    }
  }, []);

  const liner = normalizeLinerCode(code);
  const grams = parseWeightKg(weight);
  const canSave = Boolean(liner) && grams !== null && (!contaminated || note.trim().length > 0);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!canSave || !liner) return;
    const { photoKept } = enqueue({
      clientEventId: crypto.randomUUID(),
      linerCode: liner,
      weightKg: weight,
      contaminated,
      note: contaminated ? note.trim() : "",
      collectedAt: new Date().toISOString(),
      photo: photo ? await fileToDataUrl(photo) : null,
    });
    setMessage(`Saved ${liner} on this phone${photo && !photoKept ? " (phone storage full, photo left out)" : ""}.`);
    setCode("");
    setWeight("");
    setContaminated(false);
    setNote("");
    setPhoto(null);
    setPhotoKey((k) => k + 1);
    if (navigator.onLine) void sync();
  }

  return (
    <div className="space-y-5">
      <div
        className={`flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold ${
          online ? "bg-stream-green-soft text-stream-green" : "bg-stream-black-soft text-ink"
        }`}
      >
        {online ? <Wifi className="size-5" /> : <CloudOff className="size-5" />}
        <span className="flex-1">{online ? "You're online. Saved pickups sync now." : "No signal. Pickups are saved on this phone."}</span>
      </div>

      {queue.length > 0 && (
        <section className="rounded-3xl bg-white p-4 ring-1 ring-line">
          <div className="flex items-center justify-between">
            <p className="flex items-center gap-2 text-sm font-bold">
              <CloudUpload className="size-5 text-accent-600" /> Waiting to sync ({queue.length})
            </p>
            <button
              type="button"
              onClick={sync}
              disabled={syncing}
              className="flex h-10 items-center gap-1.5 rounded-xl bg-brand-700 px-3 text-xs font-semibold text-white disabled:opacity-60"
            >
              <RefreshCw className={`size-4 ${syncing ? "animate-spin" : ""}`} /> {syncing ? "Syncing…" : "Sync now"}
            </button>
          </div>
          <ul className="mt-3 divide-y divide-line">
            {queue.map((q) => (
              <li key={q.clientEventId} className="flex items-center gap-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">
                    {q.linerCode} · {q.weightKg.replace(",", ".")} kg {q.contaminated && <span className="text-stream-hazardous">· flagged</span>}
                  </p>
                  <p className={`text-xs ${q.error ? "font-medium text-stream-hazardous" : "text-muted"}`}>
                    {q.error ??
                      new Date(q.collectedAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Nairobi" }) +
                        (q.photo ? " · with photo" : "")}
                  </p>
                </div>
                {q.error && (
                  <button
                    type="button"
                    onClick={() => removeFromQueue(q.clientEventId)}
                    aria-label={`Remove ${q.linerCode}`}
                    className="flex size-10 items-center justify-center rounded-xl bg-stream-hazardous-soft text-stream-hazardous"
                  >
                    <Trash2 className="size-4" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {message && <p className="rounded-2xl bg-brand-50 p-3 text-sm font-medium text-brand-800">{message}</p>}

      <form onSubmit={save} className="space-y-4">
        <section className="space-y-3 rounded-3xl bg-white p-4 ring-1 ring-line">
          <div>
            <label htmlFor="off-code" className="text-sm font-bold">
              Liner code
            </label>
            <input
              id="off-code"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="DEMO-012"
              autoCapitalize="characters"
              className="mt-2 h-14 w-full rounded-2xl bg-canvas px-4 text-lg font-bold tracking-wider outline-none ring-1 ring-line focus:ring-brand-500"
            />
          </div>
          <div>
            <label htmlFor="off-weight" className="text-sm font-bold">
              Weight (kg)
            </label>
            <input
              id="off-weight"
              inputMode="decimal"
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              placeholder="0.0"
              className="mt-2 h-14 w-full rounded-2xl bg-canvas px-4 text-2xl font-extrabold outline-none ring-1 ring-line focus:ring-brand-500"
            />
            {weight && grams === null && <p className="mt-1 text-xs text-stream-hazardous">Enter a weight between 0.1 and 50 kg.</p>}
          </div>
          <label className="flex items-center justify-between gap-3 pt-1">
            <span className="flex items-center gap-2 text-sm font-bold">
              <TriangleAlert className={`size-5 ${contaminated ? "text-stream-hazardous" : "text-muted"}`} /> Wrong items in the liner?
            </span>
            <input
              type="checkbox"
              checked={contaminated}
              onChange={(e) => setContaminated(e.target.checked)}
              className="size-6 accent-[var(--color-stream-hazardous)]"
            />
          </label>
          {contaminated && (
            <select
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="h-12 w-full rounded-2xl bg-canvas px-3 text-sm ring-1 ring-line"
            >
              <option value="">What did you find?</option>
              {CONTAMINATION_NOTES.map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          )}
        </section>
        <PhotoPicker key={photoKey} name="offline-photo" onChange={setPhoto} />
        <button
          type="submit"
          disabled={!canSave}
          className="h-14 w-full rounded-2xl bg-brand-700 text-base font-bold text-white disabled:opacity-50"
        >
          Save on this phone
        </button>
      </form>

      <Link href="/collect" className="block text-center text-sm font-semibold text-brand-700 underline underline-offset-2">
        Back to route (needs signal)
      </Link>
    </div>
  );
}
