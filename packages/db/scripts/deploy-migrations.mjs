// Applies pending migrations during a Vercel production build, before `next build`.
// - Only production deploys migrate: preview deploys of unmerged branches never touch the live database.
// - Uses MIGRATE_DATABASE_URL (Supabase session pooler, port 5432), because migrations do not run
//   reliably through the transaction pooler (port 6543) that the app's DATABASE_URL uses.
// - If MIGRATE_DATABASE_URL is missing it warns and skips, so the deploy still goes out.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const env = process.env.VERCEL_ENV;
if (env !== "production") {
  console.log(`[migrations] Skipped: VERCEL_ENV is "${env ?? "unset"}", migrations run only on production deploys.`);
  process.exit(0);
}

const url = process.env.MIGRATE_DATABASE_URL;
if (!url) {
  console.warn("[migrations] WARNING: MIGRATE_DATABASE_URL is not set, so pending migrations were NOT applied.");
  console.warn("[migrations] Add it in Vercel (Supabase session pooler, port 5432) or run `npm run db:deploy` by hand.");
  process.exit(0);
}

console.log("[migrations] Applying pending migrations...");
const result = spawnSync("npx", ["prisma", "migrate", "deploy"], {
  cwd: fileURLToPath(new URL("..", import.meta.url)),
  env: { ...process.env, DATABASE_URL: url },
  stdio: "inherit",
  shell: process.platform === "win32",
});
process.exit(result.status ?? 1);
