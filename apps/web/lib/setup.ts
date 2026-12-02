/**
 * Estate setup (F14): schedule, households and liners, residents, collectors and rewards.
 * Every write is audited. Phone numbers are normalised to +254… and must be unique.
 */
import "server-only";
import { getPrisma } from "@takasmart/db";
import { normalizeKenyanPhone } from "@takasmart/core";

type Result = { ok: true; message: string } | { ok: false; error: string };
const prisma = () => getPrisma();
const audit = (actor: string, action: string, entity: string, after?: unknown) =>
  prisma().auditLog.create({ data: { actor, action, entity, after: after === undefined ? undefined : JSON.parse(JSON.stringify(after)) } });

export async function updateSchedule(estateId: string, day: number, time: string, actor: string): Promise<Result> {
  if (!Number.isInteger(day) || day < 0 || day > 6 || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return { ok: false, error: "Choose a day and a time like 07:00." };
  await prisma().estate.update({ where: { id: estateId }, data: { collectionDay: day, collectionTime: time } });
  await audit(actor, "estate.schedule", `estate:${estateId}`, { day, time });
  return { ok: true, message: "Collection day saved. Reminders follow the new schedule." };
}

/** Next free liner code for an estate, like "RIVE-061". */
async function nextLinerCode(estateId: string) {
  const estate = await prisma().estate.findUniqueOrThrow({ where: { id: estateId } });
  const prefix = (estate.name.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 4) || "TAKA").padEnd(4, "X");
  const existing = await prisma().liner.findMany({ where: { qrCode: { startsWith: `${prefix}-` } }, select: { qrCode: true } });
  let n = existing.reduce((m, l) => Math.max(m, Number(l.qrCode.split("-").pop()) || 0), 0);
  let code: string;
  do code = `${prefix}-${String(++n).padStart(3, "0")}`;
  while (await prisma().liner.findUnique({ where: { qrCode: code } }));
  return code;
}

export async function addHousehold(estateId: string, unitLabel: string, actor: string): Promise<Result> {
  const unit = unitLabel.trim().slice(0, 40);
  if (!unit) return { ok: false, error: "Enter the unit, like Unit 61 or Block B 4." };
  if (await prisma().household.findFirst({ where: { estateId, unitLabel: unit } })) return { ok: false, error: `${unit} already exists.` };
  const h = await prisma().household.create({ data: { estateId, unitLabel: unit } });
  const code = await nextLinerCode(estateId);
  await prisma().liner.create({ data: { householdId: h.id, qrCode: code } });
  await audit(actor, "household.create", `household:${h.id}`, { unit, code });
  return { ok: true, message: `${unit} added with liner ${code}. Print its QR from Reports.` };
}

/** Retires the household's liner and issues a new code (lost or damaged sticker). */
export async function replaceLiner(estateId: string, householdId: string, actor: string): Promise<Result> {
  const h = await prisma().household.findFirst({ where: { id: householdId, estateId } });
  if (!h) return { ok: false, error: "Household not found." };
  const code = await nextLinerCode(estateId);
  await prisma().$transaction([
    prisma().liner.updateMany({ where: { householdId, active: true }, data: { active: false } }),
    prisma().liner.create({ data: { householdId, qrCode: code } }),
  ]);
  await audit(actor, "liner.replace", `household:${householdId}`, { code });
  return { ok: true, message: `${h.unitLabel} now has liner ${code}. The old code no longer works.` };
}

export async function setHouseholdStatus(estateId: string, householdId: string, active: boolean, actor: string): Promise<Result> {
  const h = await prisma().household.findFirst({ where: { id: householdId, estateId } });
  if (!h) return { ok: false, error: "Household not found." };
  await prisma().household.update({ where: { id: h.id }, data: { status: active ? "active" : "inactive" } });
  await audit(actor, active ? "household.activate" : "household.deactivate", `household:${h.id}`);
  return { ok: true, message: `${h.unitLabel} is now ${active ? "active" : "paused (no reminders, not on the route)"}.` };
}

export async function addPerson(
  estateId: string,
  input: { role: "resident" | "collector"; name: string; phone: string; householdId?: string; language?: string },
  actor: string,
): Promise<Result> {
  const name = input.name.trim().slice(0, 80);
  const phone = normalizeKenyanPhone(input.phone);
  if (!name) return { ok: false, error: "Enter a name." };
  if (!phone) return { ok: false, error: "Enter a Kenyan mobile number, like 0712 345 678." };
  if (await prisma().user.findUnique({ where: { phone } })) return { ok: false, error: `${phone} is already registered.` };
  if (input.role === "resident") {
    const h = await prisma().household.findFirst({ where: { id: input.householdId, estateId } });
    if (!h) return { ok: false, error: "Choose the resident's unit." };
    const u = await prisma().user.create({
      data: { role: "resident", name, phone, householdId: h.id, language: input.language === "sw" ? "sw" : "en" },
    });
    await audit(actor, "resident.create", `user:${u.id}`, { household: h.unitLabel });
    return { ok: true, message: `${name} can now sign in with ${phone}. They'll see the privacy notice first.` };
  }
  const u = await prisma().user.create({ data: { role: "collector", name, phone } });
  await prisma().collectorAssignment.create({ data: { collectorId: u.id, estateId } });
  await audit(actor, "collector.create", `user:${u.id}`, { estateId });
  return { ok: true, message: `${name} can now sign in with ${phone} and sees this estate's route.` };
}

export async function unassignCollector(estateId: string, collectorId: string, actor: string): Promise<Result> {
  await prisma().collectorAssignment.deleteMany({ where: { estateId, collectorId } });
  await audit(actor, "collector.unassign", `user:${collectorId}`, { estateId });
  return { ok: true, message: "Collector removed from this estate." };
}

export async function saveReward(id: string | null, name: string, costKes: string, active: boolean, actor: string): Promise<Result> {
  const n = name.trim().slice(0, 80);
  const kes = Number(costKes.replace(/[, ]/g, ""));
  if (!n || !Number.isFinite(kes) || kes <= 0) return { ok: false, error: "Enter a reward name and a cost in KES." };
  const data = { name: n, costCents: Math.round(kes * 100), active };
  const r = id ? await prisma().reward.update({ where: { id }, data }) : await prisma().reward.create({ data });
  await audit(actor, id ? "reward.update" : "reward.create", `reward:${r.id}`, data);
  return { ok: true, message: `Reward "${n}" saved.` };
}

export async function getSetup(estateId: string) {
  const [households, collectors, rewards] = await Promise.all([
    prisma().household.findMany({
      where: { estateId },
      include: { liners: { where: { active: true } }, users: { where: { role: "resident", deletedAt: null }, select: { name: true, phone: true } } },
    }),
    prisma().collectorAssignment.findMany({ where: { estateId }, include: { collector: { select: { id: true, name: true, phone: true } } } }),
    prisma().reward.findMany({ orderBy: { costCents: "asc" } }),
  ]);
  households.sort((a, b) => a.unitLabel.localeCompare(b.unitLabel, "en", { numeric: true }));
  return { households, collectors: collectors.map((c) => c.collector), rewards };
}
