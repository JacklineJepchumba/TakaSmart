"use client";

export function PrintButton({ label = "Print or save as PDF" }: { label?: string }) {
  return (
    <button type="button" onClick={() => window.print()} className="rounded-lg bg-brand-700 px-3 py-2 text-xs font-semibold text-white print:hidden">
      {label}
    </button>
  );
}
