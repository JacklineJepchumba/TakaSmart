"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, House, Sparkles, Truck, User } from "lucide-react";

const items = [
  { href: "/", label: "Home", Icon: House },
  { href: "/pickups", label: "Pickups", Icon: Truck },
  { href: "/assistant", label: "Ask Taka", Icon: Sparkles, center: true },
  { href: "/guide", label: "Guide", Icon: BookOpen },
  { href: "/profile", label: "Profile", Icon: User },
];

export function BottomNav() {
  const path = usePathname();
  if (path.startsWith("/assistant") || path.startsWith("/signin") || path.startsWith("/collect")) return null;

  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 mx-auto max-w-[440px] px-3 pb-[max(env(safe-area-inset-bottom),10px)]">
      <ul className="relative flex items-end justify-between rounded-3xl bg-white px-2 pb-2 pt-2 shadow-[0_-8px_30px_-12px_rgb(15_58_50/0.3)] ring-1 ring-line">
        {items.map(({ href, label, Icon, center }) => {
          const active = href === "/" ? path === "/" : path.startsWith(href);
          if (center) {
            return (
              <li key={href} className="-mt-8 flex flex-1 justify-center">
                <Link href={href} className="flex flex-col items-center gap-1" aria-label="Ask Taka, the AI assistant">
                  <span className="flex size-16 items-center justify-center rounded-full bg-brand-700 text-white shadow-lg shadow-brand-700/40 ring-[6px] ring-white">
                    <Icon className="size-7" />
                  </span>
                  <span className="text-[11px] font-semibold text-brand-700">{label}</span>
                </Link>
              </li>
            );
          }
          return (
            <li key={href} className="flex flex-1 justify-center">
              <Link
                href={href}
                className={`flex flex-col items-center gap-1 rounded-xl px-2 py-1 text-[11px] font-medium ${
                  active ? "text-brand-700" : "text-muted"
                }`}
              >
                <span className={`flex size-9 items-center justify-center rounded-xl ${active ? "bg-brand-100" : ""}`}>
                  <Icon className="size-5" strokeWidth={active ? 2.4 : 2} />
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
