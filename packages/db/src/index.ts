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

/**
 * Connections each running copy of the app may hold. On Vercel many copies run at once, and
 * Supabase's session pooler allows only 15 clients in total, so each copy keeps a small pool and
 * releases idle connections quickly. Override with DATABASE_POOL_MAX.
 */
function poolMax() {
  const fromEnv = Number(process.env.DATABASE_POOL_MAX);
  if (Number.isInteger(fromEnv) && fromEnv > 0) return fromEnv;
  return process.env.VERCEL ? 3 : 10;
}

export function getPrisma() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
  if (!globalForPrisma.takasmartPrisma) {
    globalForPrisma.takasmartPrisma = new PrismaClient({
      adapter: new PrismaPg({
        connectionString: process.env.DATABASE_URL,
        max: poolMax(),
        idleTimeoutMillis: process.env.VERCEL ? 5_000 : 10_000,
      }),
    });
  }
  return globalForPrisma.takasmartPrisma;
}
