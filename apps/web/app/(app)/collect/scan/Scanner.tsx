"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CameraOff, Keyboard } from "lucide-react";

// BarcodeDetector is built into Chrome on Android, which collectors use (docs: own Android phones).
interface DetectedCode {
  rawValue: string;
}
interface BarcodeDetectorLike {
  detect(source: CanvasImageSource): Promise<DetectedCode[]>;
}
declare global {
  interface Window {
    BarcodeDetector?: new (opts: { formats: string[] }) => BarcodeDetectorLike;
  }
}

type CameraState = "starting" | "scanning" | "unsupported" | "denied";

export function Scanner() {
  const router = useRouter();
  const video = useRef<HTMLVideoElement>(null);
  const [camera, setCamera] = useState<CameraState>("starting");
  const [code, setCode] = useState("");

  const open = (value: string) => {
    const v = value.trim();
    if (v) router.push(`/collect/pickup?code=${encodeURIComponent(v)}`);
  };

  useEffect(() => {
    let stream: MediaStream | null = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let stopped = false;

    async function start() {
      if (!window.BarcodeDetector || !navigator.mediaDevices?.getUserMedia) {
        setCamera("unsupported");
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
      } catch {
        setCamera("denied");
        return;
      }
      if (stopped || !video.current) return;
      video.current.srcObject = stream;
      await video.current.play().catch(() => {});
      setCamera("scanning");
      const detector = new window.BarcodeDetector({ formats: ["qr_code"] });
      const tick = async () => {
        if (stopped || !video.current) return;
        try {
          const found = await detector.detect(video.current);
          if (found[0]?.rawValue) {
            navigator.vibrate?.(80);
            stopped = true;
            open(found[0].rawValue);
            return;
          }
        } catch {
          /* frame not ready yet */
        }
        timer = setTimeout(tick, 250);
      };
      tick();
    }
    start();
    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="space-y-5">
      <div className="relative aspect-square overflow-hidden rounded-3xl bg-ink">
        <video ref={video} playsInline muted className={`size-full object-cover ${camera === "scanning" ? "" : "hidden"}`} />
        {camera === "scanning" && (
          <div className="pointer-events-none absolute inset-[18%] rounded-3xl border-4 border-white/90 shadow-[0_0_0_999px_rgb(0_0_0/0.35)]" />
        )}
        {camera !== "scanning" && (
          <div className="flex size-full flex-col items-center justify-center gap-3 p-6 text-center text-white">
            <CameraOff className="size-10 text-accent-400" />
            <p className="text-sm">
              {camera === "starting" && "Starting the camera…"}
              {camera === "unsupported" && "This browser can't scan QR codes. Type the liner code below."}
              {camera === "denied" && "Camera access is off. Allow it in the browser, or type the liner code below."}
            </p>
          </div>
        )}
      </div>
      {camera === "scanning" && <p className="text-center text-sm text-muted">Point the camera at the QR sticker on the liner.</p>}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          open(code);
        }}
        className="space-y-2"
      >
        <label htmlFor="code" className="flex items-center gap-2 text-sm font-semibold">
          <Keyboard className="size-4" /> Or type the liner code
        </label>
        <div className="flex gap-2">
          <input
            id="code"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="DEMO-012"
            autoCapitalize="characters"
            className="h-14 min-w-0 flex-1 rounded-2xl bg-white px-4 text-lg font-bold tracking-wider outline-none ring-1 ring-line focus:ring-brand-500"
          />
          <button
            type="submit"
            aria-label="Open liner"
            disabled={!code.trim()}
            className="flex size-14 items-center justify-center rounded-2xl bg-brand-700 text-white disabled:opacity-40"
          >
            <ArrowRight className="size-6" />
          </button>
        </div>
      </form>
    </div>
  );
}
