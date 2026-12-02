/*
 * TakaSmart collector service worker: just enough offline support for pickups.
 * - Caches the offline recorder page (/collect/offline) and the scripts it needs.
 * - If a collector page can't load (no signal), shows the offline recorder instead.
 * Everything else always goes to the network.
 */
const CACHE = "takasmart-collector-v1";
const OFFLINE_URL = "/collect/offline";

async function cacheOfflinePage() {
  const cache = await caches.open(CACHE);
  const res = await fetch(OFFLINE_URL, { credentials: "include", cache: "no-store" });
  if (!res.ok || res.redirected) return; // signed out: nothing to cache
  const html = await res.clone().text();
  await cache.put(OFFLINE_URL, res);
  // The page's own scripts and styles, so it can run with no signal.
  const assets = [...html.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+)"/g)].map((m) => m[1]);
  await Promise.all([...new Set(assets)].map((url) => cache.add(url).catch(() => {})));
}

self.addEventListener("install", (event) => {
  event.waitUntil(cacheOfflinePage().catch(() => {}).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "refresh-offline-page") event.waitUntil(cacheOfflinePage().catch(() => {}));
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Built scripts never change at the same URL: cache-first.
  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) caches.open(CACHE).then((c) => c.put(req, res.clone()));
            return res;
          }),
      ),
    );
    return;
  }

  // Collector pages: network first, offline recorder when there's no signal.
  if (req.mode === "navigate" && url.pathname.startsWith("/collect")) {
    event.respondWith(
      fetch(req).catch(() => caches.match(OFFLINE_URL).then((hit) => hit || Response.error())),
    );
  }
});
