// Dev-only seed (docs section 12). Blocked in production.
import { readFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";

if (process.env.NODE_ENV === "production") throw new Error("Seed is blocked in production");
const prisma = new PrismaClient();
const items = JSON.parse(readFileSync(new URL("./sort-items.json", import.meta.url)));

await prisma.sortItem.createMany({ data: items });
const estate = await prisma.estate.create({
  data: { name: "Demo Estate", collectionDay: 3, collectionTime: "07:00" },
});
for (let i = 1; i <= 60; i++) {
  const h = await prisma.household.create({ data: { estateId: estate.id, unitLabel: `Unit ${i}` } });
  await prisma.liner.create({ data: { householdId: h.id, qrCode: `DEMO-${String(i).padStart(3, "0")}` } });
}
// TODO (Phase 4): one demo user per role, rewards (compost bag, seedlings, invoice discount).
console.log("Seeded", items.length, "draft rules, 1 estate, 60 households");
await prisma.$disconnect();
