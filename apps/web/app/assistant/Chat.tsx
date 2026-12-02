"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, ChevronLeft, SendHorizontal, Sparkles } from "lucide-react";
import type { ChatMessage, NavAction } from "@/lib/assistant";

interface Turn extends ChatMessage {
  actions?: NavAction[];
}

const SUGGESTIONS = [
  "Where do eggshells go?",
  "When is my next pickup?",
  "How do credits work?",
  "Why did I get a warning?",
  "Betri zinaenda wapi?",
];

export function Chat({ firstName, initialQuestion }: { firstName: string; initialQuestion?: string }) {
  const router = useRouter();
  const [turns, setTurns] = useState<Turn[]>([
    {
      role: "assistant",
      content: `Hi ${firstName}! I'm Taka. I can tell you which liner something goes in, check your pickups and credits, or take you to the right screen.`,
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

  async function send(text: string) {
    const q = text.trim();
    if (!q || busy) return;
    const next: Turn[] = [...turns, { role: "user", content: q }];
    setTurns(next);
    setInput("");
    setBusy(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // The greeting is UI-only, so it isn't sent.
        body: JSON.stringify({ messages: next.slice(1).map(({ role, content }) => ({ role, content })) }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const data: { reply: string; actions: NavAction[]; source: "llm" | "simulator" } = await res.json();
      setSource(data.source);
      setTurns((t) => [...t, { role: "assistant", content: data.reply, actions: data.actions }]);
    } catch {
      setTurns((t) => [...t, { role: "assistant", content: "Sorry, I couldn't connect just now. Please try again." }]);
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
            {source === "simulator" ? "Offline mode · rule-based answers" : "AI helper · sorting, pickups, credits"}
          </p>
        </div>
      </header>

      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {turns.map((t, i) => (
          <div key={i} className={`flex ${t.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className="max-w-[82%]">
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
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about an item, pickup or credits…"
          maxLength={500}
          className="h-11 flex-1 rounded-full bg-canvas px-4 text-sm outline-none ring-1 ring-line focus:ring-brand-500"
        />
        <button
          type="submit"
          disabled={!input.trim() || busy}
          aria-label="Send"
          className="flex size-11 items-center justify-center rounded-full bg-brand-700 text-white disabled:opacity-40"
        >
          <SendHorizontal className="size-5" />
        </button>
      </form>
    </div>
  );
}
