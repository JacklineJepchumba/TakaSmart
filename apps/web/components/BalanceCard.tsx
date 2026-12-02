"use client";

import { useState } from "react";
import Link from "next/link";
import { BookOpen, Eye, EyeOff, Gift, History, Scale } from "lucide-react";

export interface BalanceLabels {
  credits: string;
  verified: string;
  redeem: string;
  history: string;
  guide: string;
  show: string;
  hide: string;
}

export function BalanceCard({ balance, labels }: { balance: string; labels: BalanceLabels }) {
  const [hidden, setHidden] = useState(false);
  const actions = [
    { href: "/credits", label: labels.redeem, Icon: Gift },
    { href: "/pickups", label: labels.history, Icon: History },
    { href: "/guide", label: labels.guide, Icon: BookOpen },
  ];

  return (
    <section className="rounded-3xl bg-gradient-to-b from-white to-brand-50 p-4 shadow-[0_10px_30px_-14px_rgb(15_58_50/0.35)] ring-1 ring-line">
      <div className="flex items-center justify-center gap-2 text-sm text-muted">
        {labels.credits}
        <button
          onClick={() => setHidden((h) => !h)}
          className="text-brand-600"
          aria-label={hidden ? labels.show : labels.hide}
        >
          {hidden ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
      <p className="mt-1 text-center text-[32px] font-extrabold tracking-tight text-ink">
        {hidden ? "KES ••••" : balance}
      </p>
      <div className="mt-2 flex justify-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-100 px-3 py-1 text-xs font-semibold text-accent-600">
          <Scale className="size-3.5" />
          {labels.verified}
        </span>
      </div>
      <div className="mt-4 grid grid-cols-3 divide-x divide-line rounded-2xl bg-white ring-1 ring-line">
        {actions.map(({ href, label, Icon }) => (
          <Link key={label} href={href} className="flex flex-col items-center gap-1.5 py-3 text-xs font-medium text-ink">
            <Icon className="size-5 text-brand-700" />
            {label}
          </Link>
        ))}
      </div>
    </section>
  );
}
