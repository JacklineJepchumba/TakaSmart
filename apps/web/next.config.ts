import type { NextConfig } from "next";
import { fileURLToPath } from "node:url";

// Also read the repo-level .env (DATABASE_URL, LLM_API_KEY); apps/web/.env.local still works.
try {
  process.loadEnvFile(fileURLToPath(new URL("../../.env", import.meta.url)));
} catch {}

const nextConfig: NextConfig = {
  // Workspace packages ship TypeScript source, so Next compiles them.
  transpilePackages: ["@takasmart/core", "@takasmart/db", "@takasmart/channels"],
  // Prisma's driver adapter uses node-postgres, which must stay a server-side require.
  serverExternalPackages: ["pg", "@prisma/adapter-pg"],
  // Pickup photos are shrunk on the phone first (~150 KB); this leaves headroom.
  experimental: { serverActions: { bodySizeLimit: "2mb" } },
  turbopack: { root: fileURLToPath(new URL("../..", import.meta.url)) },
};

export default nextConfig;
