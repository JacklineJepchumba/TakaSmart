import Link from "next/link";

/** Estate tabs when a manager runs more than one estate. */
export function EstatePicker({ estates, current, base }: { estates: { id: string; name: string }[]; current: string; base: string }) {
  if (estates.length < 2) return null;
  return (
    <nav className="mb-4 flex flex-wrap gap-2">
      {estates.map((e) => (
        <Link key={e.id} href={`${base}?estate=${e.id}`}
          className={`rounded-full px-3 py-1.5 text-xs font-semibold ${e.id === current ? "bg-brand-700 text-white" : "bg-white text-brand-700 ring-1 ring-line"}`}>
          {e.name}
        </Link>
      ))}
    </nav>
  );
}

export function NoEstate() {
  return <p className="rounded-2xl bg-white p-6 text-sm text-muted ring-1 ring-line">No estate is assigned to you yet. Ask a TakaSmart admin.</p>;
}
