import { defineConfig } from "prisma/config";

// One .env for the whole repo (TakaSmart/.env). Missing file is fine (e.g. CI, Vercel).
try {
  process.loadEnvFile(new URL("../../.env", import.meta.url));
} catch {}

// DATABASE_URL is only needed for migrate/seed; `prisma generate` runs without it.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx seed/seed.ts",
  },
  datasource: { url: process.env.DATABASE_URL ?? "" },
});
