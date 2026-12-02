"use client";

import { useOptimistic, useTransition } from "react";

/** A settings switch that saves straight away through a server action. */
export function Toggle({
  on,
  label,
  help,
  action,
  disabled,
}: {
  on: boolean;
  label: string;
  help: string;
  action: (on: boolean) => Promise<void>;
  disabled?: boolean;
}) {
  const [value, setValue] = useOptimistic(on);
  const [pending, start] = useTransition();
  return (
    <label className={`flex items-start gap-3 py-3 ${disabled ? "opacity-50" : ""}`}>
      <div className="flex-1">
        <p className="text-sm font-semibold">{label}</p>
        <p className="mt-0.5 text-xs text-muted">{help}</p>
      </div>
      <input
        type="checkbox"
        className="peer sr-only"
        checked={value}
        disabled={disabled || pending}
        onChange={(e) => {
          const next = e.target.checked;
          start(async () => {
            setValue(next);
            await action(next);
          });
        }}
      />
      <span className="relative mt-0.5 h-7 w-12 shrink-0 rounded-full bg-line transition peer-checked:bg-brand-600 after:absolute after:left-1 after:top-1 after:size-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-5" />
    </label>
  );
}
