"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, Search } from "lucide-react";

interface Stop {
  householdId: string;
  unitLabel: string;
  linerCode: string | null;
  status: "todo" | "done" | "flagged";
  weightG: number | null;
}

const FILTERS = [
  { key: "todo", label: "To collect" },
  { key: "all", label: "All" },
  { key: "done", label: "Done" },
] as const;

export function RouteList({ stops }: { stops: Stop[] }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["key"]>("todo");

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return stops.filter((s) => {
      if (filter === "todo" && s.status !== "todo") return false;
      if (filter === "done" && s.status === "todo") return false;
      return !q || s.unitLabel.toLowerCase().includes(q) || (s.linerCode ?? "").toLowerCase().includes(q);
    });
  }, [stops, query, filter]);

  return (
    <section className="space-y-3">
      <div className="flex h-12 items-center gap-2 rounded-2xl bg-white px-4 ring-1 ring-line focus-within:ring-brand-500">
        <Search className="size-5 text-muted" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Find a unit or liner code"
          className="h-full flex-1 bg-transparent text-base outline-none"
        />
      </div>
      <div className="flex gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`h-10 flex-1 rounded-xl text-sm font-semibold ${
              filter === f.key ? "bg-brand-700 text-white" : "bg-white text-brand-700 ring-1 ring-line"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {shown.length === 0 && (
        <p className="rounded-2xl bg-white p-4 text-center text-sm text-muted ring-1 ring-line">
          {filter === "todo" && !query ? "Every household is collected. Great work!" : "No households match."}
        </p>
      )}

      <ul className="space-y-2">
        {shown.map((s) => {
          const chip =
            s.status === "todo"
              ? { text: "To collect", cls: "bg-brand-50 text-brand-700" }
              : s.status === "flagged"
                ? { text: `Flagged · ${(s.weightG! / 1000).toFixed(1)} kg`, cls: "bg-stream-hazardous-soft text-stream-hazardous" }
                : { text: `${(s.weightG! / 1000).toFixed(1)} kg`, cls: "bg-stream-green-soft text-stream-green" };
          const body = (
            <>
              <div className="min-w-0 flex-1">
                <p className="text-base font-bold">{s.unitLabel}</p>
                <p className="text-xs text-muted">{s.linerCode ?? "No liner"}</p>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${chip.cls}`}>{chip.text}</span>
              {s.linerCode && <ChevronRight className="size-5 text-muted" />}
            </>
          );
          return (
            <li key={s.householdId}>
              {s.linerCode ? (
                <Link
                  href={`/collect/pickup?code=${encodeURIComponent(s.linerCode)}`}
                  className="flex min-h-16 items-center gap-3 rounded-2xl bg-white px-4 py-3 ring-1 ring-line active:bg-brand-50"
                >
                  {body}
                </Link>
              ) : (
                <div className="flex min-h-16 items-center gap-3 rounded-2xl bg-white px-4 py-3 opacity-60 ring-1 ring-line">{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
