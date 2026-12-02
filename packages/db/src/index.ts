/**
 * Shared Prisma client (Prisma 7 + node-postgres driver adapter).
 * One instance per process; in dev the instance survives hot reloads.
 */
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/client.ts";

export * from "./generated/client.ts";

const globalForPrisma = globalThis as unknown as { takasmartPrisma?: InstanceType<typeof PrismaClient> };

export function hasDatabase(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

export function getPrisma() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
  if (!globalForPrisma.takasmartPrisma) {
    globalForPrisma.takasmartPrisma = new PrismaClient({
      adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
    });
  }
  return globalForPrisma.takasmartPrisma;
}
