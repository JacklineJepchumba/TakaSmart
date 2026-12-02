/**
 * Offline pickup queue (browser only). Pickups saved without signal live in localStorage
 * until they sync to /api/collector/pickups. Each keeps its clientEventId, so syncing
 * twice can never create a duplicate (the server is idempotent on that id).
 */
export interface QueuedPickup {
  clientEventId: string;
  linerCode: string;
  weightKg: string;
  contaminated: boolean;
  note: string;
  collectedAt: string; // when it really happened
  photo: string | null; // small JPEG as a data URL
  error?: string; // last sync problem the collector must fix
}

const KEY = "ts_pickup_queue_v1";
export const QUEUE_EVENT = "ts-queue-change";

export function readQueue(): QueuedPickup[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as QueuedPickup[]) : [];
  } catch {
    return [];
  }
}

function writeQueue(items: QueuedPickup[]) {
  localStorage.setItem(KEY, JSON.stringify(items));
  window.dispatchEvent(new Event(QUEUE_EVENT));
}

/** Adds a pickup. If storage is full, retries without the photo; returns whether the photo was kept. */
export function enqueue(item: QueuedPickup): { photoKept: boolean } {
  const items = readQueue().filter((i) => i.clientEventId !== item.clientEventId);
  try {
    writeQueue([...items, item]);
    return { photoKept: Boolean(item.photo) };
  } catch {
    writeQueue([...items, { ...item, photo: null }]);
    return { photoKept: false };
  }
}

export function removeFromQueue(clientEventId: string) {
  writeQueue(readQueue().filter((i) => i.clientEventId !== clientEventId));
}

export type SyncSummary = { synced: number; failed: number; signedOut: boolean; offline: boolean };

let syncing: Promise<SyncSummary> | null = null;

/** Sends every queued pickup, one at a time. Safe to call often; only one sync runs at once. */
export function syncQueue(): Promise<SyncSummary> {
  if (syncing) return syncing;
  syncing = (async () => {
    const summary: SyncSummary = { synced: 0, failed: 0, signedOut: false, offline: false };
    for (const item of readQueue()) {
      let res: Response;
      try {
        const { error: _ignored, ...body } = item;
        res = await fetch("/api/collector/pickups", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
      } catch {
        summary.offline = true;
        break; // still no signal: keep everything for later
      }
      if (res.ok) {
        removeFromQueue(item.clientEventId);
        summary.synced++;
      } else if (res.status === 401 || res.status === 403) {
        summary.signedOut = true;
        break;
      } else if (res.status >= 500) {
        summary.offline = true; // server trouble: try again later, unchanged
        break;
      } else {
        const { error } = (await res.json().catch(() => ({}))) as { error?: string };
        writeQueue(readQueue().map((i) => (i.clientEventId === item.clientEventId ? { ...i, error: error ?? "Couldn't save this pickup." } : i)));
        summary.failed++;
      }
    }
    return summary;
  })().finally(() => {
    syncing = null;
  });
  return syncing;
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}
