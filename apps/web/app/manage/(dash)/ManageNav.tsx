"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export const SECTIONS = [
  { href: "/manage", label: "Overview" },
  { href: "/manage/households", label: "Households" },
  { href: "/manage/credits", label: "Credits" },
  { href: "/manage/redemptions", label: "Rewards" },
  { href: "/manage/reports", label: "Reports" },
  { href: "/manage/rules", label: "Sort rules" },
  { href: "/manage/setup", label: "Setup" },
];

export function ManageNav() {
  const path = usePathname();
  return (
    <nav className="no-scrollbar -mx-1 flex gap-1 overflow-x-auto">
      {SECTIONS.map((s) => {
        const active = s.href === "/manage" ? path === "/manage" : path.startsWith(s.href);
        return (
          <Link
            key={s.href}
            href={s.href}
            className={`shrink-0 rounded-lg px-3 py-2 text-sm font-semibold ${active ? "bg-brand-700 text-white" : "text-brand-700 hover:bg-brand-50"}`}
          >
            {s.label}
          </Link>
        );
      })}
    </nav>
  );
}
