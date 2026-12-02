# TakaSmart

**Turn color-coded liners into a visible, rewarding composting loop.**

TakaSmart is a mobile web app for households that sort waste into four color-coded liners:
**green** (compost), **blue** (recyclables), **black** (general waste) and **hazardous**
(separate drop-off). Residents see their pickups, verified kilograms and compost credits, and can ask
**Taka**, the built-in AI assistant, where any item goes.

**Live demo:** [taka-smart-beryl.vercel.app](https://taka-smart-beryl.vercel.app/). On the sign-in page, tap
**Explore the demo** to see Wanjiru's household, or **Try the collector demo** to record pickups as Otieno.
Pickups you record as the collector show up on the resident side straight away. Best on a phone.

> **Status:** resident and collector apps, connected to PostgreSQL (demo data when no database is set). The sorting rules are an **unofficial draft**,
> not TakaTaka's list, and the name "TakaSmart" needs TakaTaka's permission before any public or real pilot.

**Pilot:** one estate, 50-100 households, weekly door collection.

## Features

### Resident app

| Screen | What residents can do |
| --- | --- |
| **Sign in** | Sign in with their registered phone number and a 6-digit code, or tap **Explore the demo** to look around without an account |
| **Home** | See their compost credits balance and kg verified this quarter, browse the four liner types, check the next pickup, jump to Ask Taka |
| **Pickups** | See the next collection day and time, totals, and the pickup history with verified or warning status |
| **Pickup details** | See the liner, weight, collector and time, the sorting status, what the collector found, and the photo proof |
| **Sort guide** | Browse all 36 draft sorting rules, grouped by liner |
| **Ask Taka** | Chat with the AI assistant (centre button in the bottom nav) |
| **Profile** | Placeholder: rewards, language (EN/SW) and consent settings come next |

All screens and Taka read live data from Postgres when a database is configured.

### Collector app (`/collect`)

Built for collectors' own Android phones: big buttons, one task per screen.

| Screen | What collectors can do |
| --- | --- |
| **Today's route** | See every household in their estate with a status chip (to collect, kg collected, flagged), how many are done, total kg and flags; search by unit or liner code |
| **Scan liner** | Scan the QR sticker with the camera (Chrome on Android), or type the liner code |
| **Record pickup** | Enter the weight with a stepper, flag wrong items with one-tap notes, take a photo; warned if the household was already collected today |
| **Pickup saved** | See what was saved and what the resident will be told |
| **Offline pickups** | With no signal, save pickups on the phone; they sync by themselves when signal returns, never twice |

How a pickup is handled:

- Each pickup carries a unique id from the phone, so a retry, double tap or second sync saves it once.
- Collectors can only record liners in the estates they're assigned to.
- A flag never changes credits. The household's first flag gets a friendly tip, the second a warning,
  and later ones a repeat warning (messages are simulated until WhatsApp/SMS is connected).
- Photos are shrunk on the phone (about 100 to 200 KB), shown only to that household and its collectors,
  and deleted after 30 days by a daily job.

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
cd TakaSmart
npm install
npm run dev
```

Open http://localhost:3000. On a desktop, use your browser's device toolbar (phone size) for the intended look.

Without a database the app shows built-in demo data. Set `DATABASE_URL` (see [Database setup](#database-setup))
and it reads everything from Postgres instead.

To turn on the AI mode, add these to `.env` at the repo root (or `apps/web/.env.local`):

```bash
LLM_API_KEY=your-anthropic-api-key
LLM_MODEL=claude-haiku-5-5   # optional, this is the default
SESSION_SECRET=any-long-random-string   # signs the sign-in cookie; set it on Vercel too
```

## Scripts

Run these from the repo root.

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the resident app in development mode |
| `npm run build` | Production build of the resident app |
| `npm test` | Run the tests (credits and sort-rule lookup) |
| `npm run typecheck` | Type-check all workspaces |
| `npm run db:migrate` | Apply migrations to your dev database (creates new ones after schema changes) |
| `npm run db:deploy` | Apply migrations only, for a hosted database |
| `npm run db:seed` | Load the draft rules and demo estate (dev only, runs once) |

## Project layout

```
apps/web/                 Next.js app: resident screens and the collector app
  app/                    Screens: home, pickups, pickups/[id], guide, profile, assistant
  app/api/chat/           Ask Taka endpoint (Claude or simulator)
  components/             Bottom nav, balance card, liner cards, icons
  lib/assistant.ts        Taka's system prompt, navigation rules and offline simulator
  app/signin/             Sign-in page: phone code or Explore the demo
  lib/session.ts          Signed session cookie
  lib/otp.ts              Sign-in codes: create, verify, limits
  proxy.ts                Sends visitors without a session to /signin
  lib/data.ts             The signed-in resident's data from Postgres, or demo data when DATABASE_URL is unset
  lib/demo-data.ts        Demo resident, pickups and credits (same as the seed's Unit 12)
  app/collect/            Collector app: route, scan, pickup form, saved, offline
  lib/pickups.ts          Route list, liner lookup, recording a pickup (idempotent)
  lib/photos.ts           Pickup photos: checks, storage, who can see them, 30-day clean-up
  lib/offline-queue.ts    Pickups saved on the phone and synced later
  public/sw.js            Service worker that keeps the offline recorder working with no signal
  vercel.json             Daily photo clean-up job
packages/core/            Business logic: credits, sort-rule lookup, phone numbers, weights, liner codes, warning levels
packages/channels/        WhatsApp / SMS / OTP interfaces and simulators (planned)
packages/db/              Prisma 7 schema (21 tables), migrations (incl. ledger guards), seed, shared client
config/brand.ts           Product name, single place to rename
docs/                     Documentation pack and open items
```

## Tech stack

Next.js 16 · React 19 · TypeScript · Tailwind CSS 4 · Anthropic SDK (Claude) · Lucide icons ·
Plus Jakarta Sans · Prisma 7 + PostgreSQL · Vitest

## Database setup

PostgreSQL 15+ with Prisma 7 (no Rust engine at runtime; it connects through the `pg` driver adapter).

```bash
cp .env.example .env      # one .env at the repo root for the database scripts and the app
docker compose up -d db   # or point DATABASE_URL at any Postgres
npm run db:migrate        # creates all 21 tables, plus the append-only ledger trigger
npm run db:seed           # 36 draft rules, Demo Estate, 60 households, demo resident, 2 collectors
```

`npm install` runs `prisma generate` for you. The first migration
(`packages/db/prisma/migrations/20261202120000_init`) includes the ledger guards: balances can't go
negative and `credit_ledger` rows can't be updated or deleted. Because of that, the seed only runs on an
empty database; use `npx prisma migrate reset` in `packages/db` to start over (dev only).

### Signing in

- Only residents and collectors already in the database can sign in; there's no self sign-up. Try it with
  the seeded numbers **0700 000 012** (Wanjiru, resident) or **0700 000 101** (Otieno, collector).
- Until a real SMS provider is connected (`CHANNEL_MODE=simulator`, the default), the code appears on screen
  as a "simulated SMS". Don't load real residents' numbers until real SMS is in place.
- Codes expire after 10 minutes, allow 5 tries, and a number can request at most 5 codes an hour.
- **Explore the demo** signs in as the resident whose phone is `DEMO_RESIDENT_PHONE` (default: Wanjiru)
  and shows a demo banner. It also works with no database, using the built-in demo data.
- **Try the collector demo** signs in as the collector whose phone is `COLLECTOR_DEMO_PHONE`
  (default: Otieno). It needs the database.

### Environment variables for hosting

| Variable | Needed for |
| --- | --- |
| `DATABASE_URL` | Everything except the built-in demo |
| `SESSION_SECRET` | Signing sign-in cookies; any long random string |
| `LLM_API_KEY` | Claude answers in Ask Taka (optional) |
| `CRON_SECRET` | The daily photo clean-up job (any long random string) |
| `PHOTO_RETENTION_DAYS` | How long pickup photos are kept (default 30) |

## Roadmap

- [x] Architecture, database schema and credit model
- [x] Resident app: Home, Pickups, Pickup details, Sort guide
- [x] Ask Taka AI assistant with offline fallback
- [x] Connect the app to Postgres
- [x] Sign-in with phone codes, plus a no-account demo
- [ ] Real SMS delivery for sign-in codes (Africa's Talking or similar)
- [x] Collector app: route list, QR scan, weight, photo, contamination flags, offline sync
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
