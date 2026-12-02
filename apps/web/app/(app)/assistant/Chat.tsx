"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Camera, ChevronLeft, SendHorizontal, Sparkles } from "lucide-react";
import { shrinkPhoto } from "@/lib/image";
import type { ChatMessage, NavAction } from "@/lib/assistant";

interface Turn extends ChatMessage {
  actions?: NavAction[];
  image?: string; // data URL shown in the chat; sent once with that question
}

export interface ChatText {
  greeting: string;
  error: string;
  offline: string;
  online: string;
  placeholder: string;
  send: string;
  photo: string;
  photoQuestion: string;
  suggestions: string[];
}

export function Chat({ text: copy, initialQuestion }: { text: ChatText; initialQuestion?: string }) {
  const SUGGESTIONS = copy.suggestions;
  const router = useRouter();
  const [turns, setTurns] = useState<Turn[]>([
    {
      role: "assistant",
      content: copy.greeting,
    },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [source, setSource] = useState<"llm" | "simulator" | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const asked = useRef(false);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [turns, busy]);

  const photoInput = useRef<HTMLInputElement>(null);

  async function sendPhoto(file: File | undefined) {
    if (!file || busy) return;
    try {
      const small = await shrinkPhoto(file, 768, 0.7);
      const image = await new Promise<string>((resolve, reject) => {
        const r = new FileReader();
        r.onload = () => resolve(String(r.result));
        r.onerror = () => reject(r.error);
        r.readAsDataURL(small);
      });
      await send(input.trim() || copy.photoQuestion, image);
    } catch {
      setTurns((t) => [...t, { role: "assistant", content: copy.error }]);
    } finally {
      if (photoInput.current) photoInput.current.value = "";
    }
  }

  async function send(text: string, image?: string) {
    const q = text.trim();
    if (!q || busy) return;
    const next: Turn[] = [...turns, { role: "user", content: q, image }];
    setTurns(next);
    setInput("");
    setBusy(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // The greeting is UI-only, so it isn't sent.
        body: JSON.stringify({ messages: next.slice(1).map(({ role, content }) => ({ role, content })), image }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const data: { reply: string; actions: NavAction[]; source: "llm" | "simulator" } = await res.json();
      setSource(data.source);
      setTurns((t) => [...t, { role: "assistant", content: data.reply, actions: data.actions }]);
    } catch {
      setTurns((t) => [...t, { role: "assistant", content: copy.error }]);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (initialQuestion && !asked.current) {
      asked.current = true;
      send(initialQuestion);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuestion]);

  return (
    <div className="flex h-dvh flex-col">
      <header className="flex items-center gap-3 border-b border-line bg-white px-4 py-3">
        <button onClick={() => router.back()} aria-label="Back" className="flex size-9 items-center justify-center rounded-full">
          <ChevronLeft className="size-6" />
        </button>
        <span className="flex size-10 items-center justify-center rounded-full bg-brand-700">
          <Sparkles className="size-5 text-accent-400" />
        </span>
        <div className="flex-1">
          <p className="text-sm font-bold">Taka</p>
          <p className="text-[11px] text-muted">
            {source === "simulator" ? copy.offline : copy.online}
          </p>
        </div>
      </header>

      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {turns.map((t, i) => (
          <div key={i} className={`flex ${t.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className="max-w-[82%]">
              {t.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={t.image} alt="" className="mb-1 ml-auto max-h-48 rounded-2xl object-cover ring-1 ring-line" />
              )}
              <div
                className={`whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                  t.role === "user"
                    ? "rounded-br-md bg-brand-700 text-white"
                    : "rounded-bl-md bg-white text-ink ring-1 ring-line"
                }`}
              >
                {t.content}
              </div>
              {t.actions && t.actions.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {t.actions.map((a) => (
                    <Link
                      key={a.href + a.label}
                      href={a.href}
                      className="inline-flex items-center gap-1 rounded-full bg-accent-100 px-3 py-1.5 text-xs font-semibold text-accent-600"
                    >
                      {a.label} <ArrowRight className="size-3.5" />
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
        {busy && (
          <div className="flex justify-start" aria-live="polite" aria-label="Taka is typing">
            <div className="flex gap-1 rounded-2xl rounded-bl-md bg-white px-4 py-3.5 ring-1 ring-line">
              {[0, 150, 300].map((d) => (
                <span key={d} className="size-2 animate-bounce rounded-full bg-brand-500" style={{ animationDelay: `${d}ms` }} />
              ))}
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {turns.length <= 1 && (
        <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 pb-2">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              onClick={() => send(s)}
              className="shrink-0 rounded-full bg-white px-3 py-1.5 text-xs font-medium text-brand-700 ring-1 ring-brand-200"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="flex items-center gap-2 border-t border-line bg-white px-3 pb-[max(env(safe-area-inset-bottom),12px)] pt-3"
      >
        <input
          ref={photoInput}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => sendPhoto(e.target.files?.[0])}
        />
        <button
          type="button"
          onClick={() => photoInput.current?.click()}
          disabled={busy}
          aria-label={copy.photo}
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700 disabled:opacity-40"
        >
          <Camera className="size-5" />
        </button>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={copy.placeholder}
          maxLength={500}
          className="h-11 flex-1 rounded-full bg-canvas px-4 text-sm outline-none ring-1 ring-line focus:ring-brand-500"
        />
        <button
          type="submit"
          disabled={!input.trim() || busy}
          aria-label={copy.send}
          className="flex size-11 items-center justify-center rounded-full bg-brand-700 text-white disabled:opacity-40"
        >
          <SendHorizontal className="size-5" />
        </button>
      </form>
    </div>
  );
}
