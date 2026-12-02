"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CloudUpload } from "lucide-react";
import { QUEUE_EVENT, readQueue } from "@/lib/offline-queue";

/** "3 pickups waiting to sync" bar on the route page; hidden when the queue is empty. */
export function PendingSync() {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const update = () => setCount(readQueue().length);
    update();
    window.addEventListener(QUEUE_EVENT, update);
    window.addEventListener("storage", update);
    return () => {
      window.removeEventListener(QUEUE_EVENT, update);
      window.removeEventListener("storage", update);
    };
  }, []);
  if (!count) return null;
  return (
    <Link href="/collect/offline" className="flex items-center gap-3 rounded-2xl bg-accent-100 px-4 py-3 text-sm font-semibold text-accent-600">
      <CloudUpload className="size-5" />
      <span className="flex-1">
        {count} pickup{count > 1 ? "s" : ""} waiting to sync
      </span>
      <span className="underline underline-offset-2">Open</span>
    </Link>
  );
}
