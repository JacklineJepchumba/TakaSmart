# TakaSmart

Resident-engagement and verification layer for household composting: color-coded liners
(green / blue / black / hazardous) become a visible, rewarding composting loop.
Personal project with simulated integrations (WhatsApp, SMS, OTP, photo analysis, LLM).

**Pilot:** one estate, 50-100 households, weekly door collection.
**Full plan:** [`docs/TakaSmart_Documentation_Pack.pdf`](docs/TakaSmart_Documentation_Pack.pdf) · open questions: [`docs/OPEN_ITEMS.md`](docs/OPEN_ITEMS.md)

> Status: Phase 2 (Architecture) complete, awaiting plan approval. The sorting rules are an
> **unofficial draft**, not TakaTaka's list. "TakaSmart" needs TakaTaka's permission before any public/real pilot.

## Layout

```
apps/web/            Next.js app: resident page, collector PWA, dashboards, API (not started)
packages/core/       Business logic: credits (done), sorting, warnings, reminders (planned)
packages/channels/   WhatsApp/SMS/OTP/LLM interfaces + simulators (planned)
packages/db/         Prisma schema (19 tables), ledger guards SQL, draft rule seed (36 items)
config/brand.ts      Product name, single place to rename
docs/                Documentation pack and open items
```

## Setup (planned, unverified until the build starts)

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
