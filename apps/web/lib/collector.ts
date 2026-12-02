/**
 * Collector data: who is signed in and which estates they serve.
 * API rule (docs section 6): collectors only see the estates they are assigned to.
 */
import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { getPrisma } from "@takasmart/db";
import { requireCollectorSession } from "./session";

export const getCollector = cache(async () => {
  const session = await requireCollectorSession();
  const user = await getPrisma().user.findUnique({
    where: { id: session.sub },
    include: { assignments: { include: { estate: true }, orderBy: { createdAt: "asc" } } },
  });
  if (!user || user.role !== "collector") redirect("/signout");
  return {
    id: user.id,
    name: user.name ?? "Collector",
    firstName: (user.name ?? "Collector").split(" ")[0],
    isDemo: session.demo,
    estates: user.assignments.map((a) => a.estate),
  };
});

export type Collector = Awaited<ReturnType<typeof getCollector>>;
