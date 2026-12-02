# TakaSmart

**Turn color-coded liners into a visible, rewarding composting loop.**

TakaSmart is a mobile web app for households that sort waste into four color-coded liners:
**green** (compost), **blue** (recyclables), **black** (general waste) and **hazardous**
(separate drop-off). Residents see their pickups, verified kilograms and compost credits, and can ask
**Taka**, the built-in AI assistant, where any item goes.

![TakaSmart resident app: Home, Pickups, Pickup details and the Ask Taka chat](docs/screenshots/resident-app.png)

> **Status:** resident app prototype running on demo data. The sorting rules are an **unofficial draft**,
> not TakaTaka's list, and the name "TakaSmart" needs TakaTaka's permission before any public or real pilot.

**Pilot:** one estate, 50-100 households, weekly door collection.

## Features

| Screen | What residents can do |
| --- | --- |
| **Home** | See their compost credits balance and kg verified this quarter, browse the four liner types, check the next pickup, jump to Ask Taka |
| **Pickups** | See the next collection day and time, totals, and the pickup history with verified or warning status |
| **Pickup details** | See the liner, weight, collector and time, the sorting status, what the collector found, and the photo proof |
| **Sort guide** | Browse all 36 draft sorting rules, grouped by liner |
| **Ask Taka** | Chat with the AI assistant (centre button in the bottom nav) |
| **Profile** | Placeholder: rewards, language (EN/SW) and consent settings come next |

### Ask Taka, the AI assistant

Taka helps residents find their way around the app:

- **Sorting:** "Where do eggshells go?" or "Betri zinaenda wapi?" gets the right liner and the reason,
  using only the draft sort rules. Unknown items get the safe default (black liner) and a suggestion to ask the collector.
- **Pickups and credits:** next pickup, pickup history, why a pickup got a warning, and how credits are calculated.
- **Navigation:** answers come with buttons that open the right screen, such as "See that pickup" or "See green items".

It runs in one of two modes:

| Mode | When | How it answers |
| --- | --- | --- |
| **AI (Claude)** | `LLM_API_KEY` is set | Claude, grounded in the sort rules and the resident's data, replies in English or Swahili |
| **Offline simulator** | No key, or the AI call fails | Rule-based matching on the same sort rules; free and always available |

Only demo data is sent to the AI. Real resident data must not be sent until consent and a privacy notice
are in place (Kenya Data Protection Act 2019).

### Design

The UI follows a clean recycling-app style: deep teal-green primary, mint surfaces, warm amber accents,
rounded cards, liner cards with concentric-ring illustrations, and a bottom nav with a raised centre button.
Colors live in [`apps/web/app/globals.css`](apps/web/app/globals.css). Each liner has its own color.

## Quick start

Requires Node.js 20.9 or later.

```bash
git clone https://github.com/JacklineJepchumba/TakaSmart.git
cd TakaSmart/TakaSmart
npm install
npm run dev
```

Open http://localhost:3000. On a desktop, use your browser's device toolbar (phone size) for the intended look.

To turn on the AI mode, create `apps/web/.env.local`:

```bash
LLM_API_KEY=your-anthropic-api-key
LLM_MODEL=claude-haiku-5-5   # optional, this is the default
```

## Scripts

Run these from the `TakaSmart/` folder.

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the resident app in development mode |
| `npm run build` | Production build of the resident app |
| `npm test` | Run the tests (credits and sort-rule lookup) |
| `npm run typecheck` | Type-check all workspaces |
| `npm run db:migrate` / `npm run db:seed` | Database setup (planned, see below) |

## Project layout

```
apps/web/                 Next.js resident app
  app/                    Screens: home, pickups, pickups/[id], guide, profile, assistant
  app/api/chat/           Ask Taka endpoint (Claude or simulator)
  components/             Bottom nav, balance card, liner cards, icons
  lib/assistant.ts        Taka's system prompt, navigation rules and offline simulator
  lib/demo-data.ts        Demo resident, pickups and credits (until the API uses Postgres)
packages/core/            Business logic: credits and sort-rule lookup (done); warnings, reminders (planned)
packages/channels/        WhatsApp / SMS / OTP interfaces and simulators (planned)
packages/db/              Prisma schema (19 tables), ledger guards SQL, draft rule seed (36 items)
config/brand.ts           Product name, single place to rename
docs/                     Documentation pack, open items, screenshots
```

## Tech stack

Next.js 16 · React 19 · TypeScript · Tailwind CSS 4 · Anthropic SDK (Claude) · Lucide icons ·
Plus Jakarta Sans · Prisma + PostgreSQL (planned) · Vitest

## Database setup (planned, not wired to the app yet)

```bash
cp .env.example .env
docker compose up -d db
npm run db:migrate   # append packages/db/prisma/sql/ledger_guards.sql to the first migration
npm run db:seed
```

## Roadmap

- [x] Architecture, database schema and credit model
- [x] Resident app: Home, Pickups, Pickup details, Sort guide
- [x] Ask Taka AI assistant with offline fallback
- [ ] Connect the app to Postgres and add sign-in (phone OTP)
- [ ] Collector PWA: scan liner QR, weigh, photo, flag contamination
- [ ] Rewards, redemptions and language switch (EN/SW)
- [ ] Manager dashboard and credit runs
- [ ] WhatsApp / SMS reminders

Decisions still waiting on TakaTaka are listed in [docs/OPEN_ITEMS.md](docs/OPEN_ITEMS.md).

## Key decisions

- Money is stored as integer KES cents and weight as integer grams.
- The credit ledger is append-only, enforced by a database trigger.
- Pickups, reminders and credit runs use idempotency keys.
- `batch_id` is reserved for later compost-plant traceability.
- Credits: 15% of net compost revenue, shared by each household's verified kg. Contaminated pickups don't count toward kg.
- Sorting mistakes get warnings only, never surcharges.
- No real resident data until real channels and a privacy notice exist (Kenya Data Protection Act 2019).
