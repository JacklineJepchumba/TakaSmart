import { Biohazard, Leaf, Recycle, Trash2, type LucideProps } from "lucide-react";
import type { Stream } from "@takasmart/core";

const ICONS = { green: Leaf, blue: Recycle, black: Trash2, hazardous: Biohazard } as const;

export function StreamIcon({ stream, ...props }: { stream: Stream } & LucideProps) {
  const Icon = ICONS[stream];
  return <Icon aria-hidden {...props} />;
}
