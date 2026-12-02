# TakaSmart

Resident-engagement and verification layer for household composting: color-coded liners
(green / blue / black / hazardous) become a visible, rewarding composting loop.
Simulated integrations (WhatsApp, SMS, OTP, photo analysis, LLM).

**Pilot:** one estate, 50-100 households, weekly door collection.

> Status: Phase 2 (Architecture) complete, awaiting plan approval. The sorting rules are an
> **unofficial draft**, not TakaTaka's list. "TakaSmart" needs TakaTaka's permission before any public/real pilot.

## Layout

```
apps/web/            Next.js resident app (Home, Pickups, Sort guide, Ask Taka chatbot) on demo data
packages/core/       Business logic: credits and sort-rule lookup (done), warnings, reminders (planned)
packages/channels/   WhatsApp/SMS/OTP/LLM interfaces + simulators (planned)
packages/db/         Prisma schema (19 tables), ledger guards SQL, draft rule seed (36 items)
config/brand.ts      Product name, single place to rename
docs/                Documentation pack and open items
```

## Run the resident app

```
npm install
npm run dev          # http://localhost:3000 (open it in a phone-sized window)
```

The app uses demo data from `apps/web/lib/demo-data.ts` for now; no database needed.

**Ask Taka (AI assistant).** The centre nav button opens a chat that answers sorting questions from the
36 draft rules, explains pickups and credits, and links to the right screen. Set `LLM_API_KEY` (an
Anthropic API key) in `apps/web/.env.local` to use Claude (`LLM_MODEL`, default `claude-haiku-5-5`).
Without a key, or if the call fails, it falls back to a rule-based simulator, so the demo always works.
Only send demo data to the LLM until there is consent and a privacy notice for real residents.

## Database setup (planned, unverified)

```
cp .env.example .env
docker compose up -d db
npm install
npm run db:migrate   # remember to append packages/db/prisma/sql/ledger_guards.sql to the first migration
npm run db:seed
npm test
```

## Key decisions
Integer money (KES cents) and weights (grams) · append-only credit ledger (DB trigger) ·
idempotency keys on pickups, reminders and credit runs · `batch_id` reserved for later plant traceability ·
warnings only, no surcharges.

No real resident data until real channels and a privacy notice exist (Kenya Data Protection Act 2019).
