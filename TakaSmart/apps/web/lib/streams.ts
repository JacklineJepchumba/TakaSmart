import type { Stream, SortRule } from "@takasmart/core";
import rulesJson from "../../../packages/db/seed/sort-items.json";

export const rules = rulesJson as SortRule[];

export const STREAMS: Stream[] = ["green", "blue", "black", "hazardous"];

export const streamMeta: Record<
  Stream,
  { name: string; short: string; blurb: string; bg: string; soft: string; text: string }
> = {
  green: {
    name: "Green",
    short: "Compost",
    blurb: "Food scraps & garden waste",
    bg: "bg-stream-green",
    soft: "bg-stream-green-soft",
    text: "text-stream-green",
  },
  blue: {
    name: "Blue",
    short: "Recyclables",
    blurb: "Clean paper, plastic, cans, glass",
    bg: "bg-stream-blue",
    soft: "bg-stream-blue-soft",
    text: "text-stream-blue",
  },
  black: {
    name: "Black",
    short: "General",
    blurb: "Everything else",
    bg: "bg-stream-black",
    soft: "bg-stream-black-soft",
    text: "text-stream-black",
  },
  hazardous: {
    name: "Hazardous",
    short: "Drop-off",
    blurb: "Never in a liner",
    bg: "bg-stream-hazardous",
    soft: "bg-stream-hazardous-soft",
    text: "text-stream-hazardous",
  },
};

export const countByStream = (s: Stream) => rules.filter((r) => r.stream === s).length;
