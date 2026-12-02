// Dev-only seed (docs section 12). Blocked in production.
// Creates the draft sort rules, a demo estate with 60 households, staff users,
// one fully populated demo resident (Unit 12) for the resident app, and two collectors
// assigned to the estate (Otieno, +254700000101, is the collector demo account).
import { readFileSync } from "node:fs";
import { getPrisma } from "../src/index.ts";

if (process.env.NODE_ENV === "production") throw new Error("Seed is blocked in production");

const prisma = getPrisma();
const items = JSON.parse(readFileSync(new URL("./sort-items.json", import.meta.url), "utf8"));

// credit_ledger is append-only (DB trigger), so the seed never deletes: it runs once.
if (await prisma.estate.count()) {
  console.log("Database already seeded; nothing to do. Reset with `npx prisma migrate reset` (dev only).");
  await prisma.$disconnect();
  process.exit(0);
}

await prisma.sortItem.createMany({ data: items });

const estate = await prisma.estate.create({
  data: { name: "Demo Estate", address: "Kilimani, Nairobi", collectionDay: 3, collectionTime: "07:00" },
});

const households = [];
for (let i = 1; i <= 60; i++) {
  const h = await prisma.household.create({ data: { estateId: estate.id, unitLabel: `Unit ${i}` } });
  const liner = await prisma.liner.create({ data: { householdId: h.id, qrCode: `DEMO-${String(i).padStart(3, "0")}` } });
  households.push({ ...h, linerId: liner.id });
}
const unit12 = households[11];

const [otieno, akinyi] = await Promise.all([
  prisma.user.create({ data: { role: "collector", name: "Otieno M.", phone: "+254700000101" } }),
  prisma.user.create({ data: { role: "collector", name: "Akinyi W.", phone: "+254700000102" } }),
]);
await prisma.collectorAssignment.createMany({
  data: [otieno, akinyi].map((c) => ({ collectorId: c.id, estateId: estate.id })),
});
const manager = await prisma.user.create({ data: { role: "manager", name: "Estate Manager", email: "manager@demo.local" } });
await prisma.estate.update({ where: { id: estate.id }, data: { managerUserId: manager.id } });

const wanjiru = await prisma.user.create({
  data: { role: "resident", name: "Wanjiru", phone: "+254700000012", householdId: unit12.id, language: "en" },
});

// Weekly green-liner pickups for Unit 12 (Wednesdays, 07:00-07:20 Nairobi time).
const pickups = [
  { at: "2026-10-21T07:02:00+03:00", g: 3_700, by: otieno },
  { at: "2026-10-28T07:15:00+03:00", g: 4_800, by: otieno },
  { at: "2026-11-04T07:09:00+03:00", g: 5_100, by: akinyi },
  { at: "2026-11-11T07:20:00+03:00", g: 4_600, by: otieno, note: "A plastic bag was found in the green liner. Plastic bags go in the black liner." },
  { at: "2026-11-18T07:05:00+03:00", g: 3_900, by: otieno },
  { at: "2026-11-25T07:12:00+03:00", g: 4_300, by: otieno },
];
for (const p of pickups) {
  const event = await prisma.collectionEvent.create({
    data: {
      householdId: unit12.id,
      collectorId: p.by.id,
      linerId: unit12.linerId,
      collectedAt: new Date(p.at),
      weightG: p.g,
      contaminated: Boolean(p.note),
      contaminationNote: p.note ?? null,
      clientEventId: `seed-${unit12.unitLabel}-${p.at}`,
      status: p.note ? "warning" : "verified",
    },
  });
  if (p.note) {
    await prisma.contaminationIncident.create({
      data: { householdId: unit12.id, collectionEventId: event.id, level: "educate", messageSentAt: event.collectedAt },
    });
  }
}

// Two past credit runs; Unit 12's share brings the balance to KES 420.00.
let balance = 0;
for (const run of [
  { start: "2026-09-01", end: "2026-09-30", revenue: 1_400_000, share: 23_500 },
  { start: "2026-10-01", end: "2026-10-31", revenue: 1_250_000, share: 18_500 },
]) {
  const revenue = await prisma.compostRevenue.create({
    data: { periodStart: new Date(run.start), periodEnd: new Date(run.end), netRevenueCents: run.revenue, enteredBy: manager.id, note: "Demo data" },
  });
  const creditRun = await prisma.creditRun.create({
    data: {
      revenueId: revenue.id,
      estateId: estate.id,
      poolCents: Math.floor((run.revenue * 15) / 100),
      totalVerifiedG: 400_000,
      status: "completed",
      runAt: new Date(`${run.end}T18:00:00+03:00`),
    },
  });
  balance += run.share;
  await prisma.creditLedger.create({
    data: { userId: wanjiru.id, householdId: unit12.id, runId: creditRun.id, type: "earn", amountCents: run.share, balanceAfterCents: balance, ref: `run:${run.start.slice(0, 7)}` },
  });
}

await prisma.reward.createMany({
  data: [
    { name: "5 kg compost bag", costCents: 30_000 },
    { name: "Seedling tray (6 seedlings)", costCents: 20_000 },
    { name: "KES 100 off your collection invoice", costCents: 10_000 },
  ],
});

console.log(`Seeded ${items.length} draft rules, 1 estate, 60 households, demo resident Wanjiru (Unit 12)`);
await prisma.$disconnect();
