import Link from "next/link";
import { ChevronLeft } from "lucide-react";

export function PageHeader({ title, back }: { title: string; back?: string }) {
  return (
    <header className="relative flex h-12 items-center justify-center">
      {back && (
        <Link href={back} aria-label="Back" className="absolute left-0 flex size-10 items-center justify-center rounded-full text-ink">
          <ChevronLeft className="size-6" />
        </Link>
      )}
      <h1 className="text-lg font-bold text-brand-700">{title}</h1>
    </header>
  );
}
