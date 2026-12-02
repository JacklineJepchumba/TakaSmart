"use client";

import { useEffect } from "react";
import { syncQueue } from "@/lib/offline-queue";

/** Registers the collector service worker and syncs queued pickups whenever signal returns. */
export function ServiceWorker() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/" })
        .then((reg) => (reg.active ?? reg.installing ?? reg.waiting)?.postMessage("refresh-offline-page"))
        .catch(() => {});
    }
    const onOnline = () => void syncQueue();
    window.addEventListener("online", onOnline);
    if (navigator.onLine) void syncQueue();
    return () => window.removeEventListener("online", onOnline);
  }, []);
  return null;
}
