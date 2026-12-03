# TakaSmart


TakaSmart is a mobile web app for households that sort waste into four color-coded liners:
**green** (compost), **blue** (recyclables), **black** (general waste) and **hazardous**
(separate drop-off). Residents see their pickups, verified kilograms and compost credits and can ask
**Taka**, the built-in AI assistant, where any item goes. Collectors record pickups from their phones,
even without signal, and estate managers run credit payouts, approve rewards and track the estate.

**Live demo:** [taka-smart-beryl.vercel.app](https://taka-smart-beryl.vercel.app/). No account needed:

| Demo | Where | What you can do |
| --- | --- | --- |
| **Explore the demo** | Sign-in page | Wanjiru's household: credits, pickups, messages, rewards, Ask Taka, English/Kiswahili |
| **Try the collector demo** | Sign-in page | Otieno's route: scan or type a liner code, weigh, flag, photo, offline mode |
| **Try the manager demo** | Sign-in page → Staff sign-in | The estate dashboard, view-only |

Pickups you record as the collector appear on Wanjiru's screens straight away. Best on a phone
(the manager dashboard is for a laptop).

> **Status:** pilot-ready prototype on PostgreSQL. The sorting rules are an **unofficial draft**, not
> TakaTaka's list; the Swahili text is a draft for native-speaker review; messages are simulated until
> SMS is switched on; and the name "TakaSmart" needs TakaTaka's permission before a real pilot.

**Pilot:** one estate, 50-100 households, weekly door collection.

## Features

### Residents

| Screen | What residents can do |
| --- | --- |
| **Sign in** | Registered phone number + 6-digit code (simulated SMS until live), or **Explore the demo** |
| **Welcome** | First sign-in only: privacy notice, language choice, reminders on/off, then consent is recorded |
| **Home** | Credits balance, kg verified this quarter, the four liners, next pickup, Ask Taka, message bell |
| **Pickups** | Next collection, totals, and history with verified/warning status; Pickup details with the collector's photo |
| **Messages** | Reminders, thank-you/impact notes, sorting tips and reward updates sent to their phone |
| **Credits and rewards** | Balance, history, request a reward (the balance drops only when the manager approves) |
| **Sort guide** | Every rule by liner, in English or Kiswahili |
| **Ask Taka** | Chat in English or Kiswahili, or ask with a photo |
| **Profile** | Language, collection reminders, messages consent, privacy summary, delete my data, sign out |

### Collectors (`/collect`)

Built for collectors' own Android phones: big buttons, one task per screen.

| Screen | What collectors can do |
| --- | --- |
| **Today's route** | Every household with a status chip, how many are done, total kg and flags; search |
| **Scan liner** | Camera QR scanning (Chrome on Android) or type the code |
| **Record pickup** | Weight stepper, one-tap contamination notes, photo; warned if already collected today |
| **Offline pickups** | No signal: pickups are saved on the phone and sync by themselves later, never twice |

### Estate managers (`/manage`)

| Section | What managers can do |
| --- | --- |
| **Overview** | Participation, verified kg, contamination rate (28 days), verified kg per week, things waiting |
| **Households** | Every unit with residents, liner, last pickup, kg, flags and credits |
| **Credits** | Enter net compost revenue for a period, preview every household's share, then pay |
| **Rewards** | Approve, reject or mark delivered; residents are told |
| **Reports** | Monthly impact report (print or PDF), CSV downloads, printable liner QR stickers |
| **Sort rules** | Edit rules, and review questions Taka couldn't answer clearly |
| **Setup** | Collection day and time, households and liner codes, residents, collectors, rewards |

Managers sign in with email and password and only see their own estate(s). Every change is recorded
in the audit log.

### Ask Taka, the AI assistant

- **Sorting:** "Where do eggshells go?" or "Betri zinaenda wapi?" gets the liner and the reason, using
  only the sort rules. Unknown items get the safe default (black liner) and go to the manager's review queue.
- **Photos:** a best-effort suggestion from a photo, clearly labelled, when the AI is connected; otherwise
  Taka asks for the item's name.
- **Pickups and credits:** next pickup, history, why a pickup got a warning, how credits work.
- **Navigation:** answers come with buttons that open the right screen.

| Mode | When | How it answers |
| --- | --- | --- |
| **AI (Claude)** | `LLM_API_KEY` is set | Claude, grounded in the rules and the resident's data |
| **Rule-based** | No key, or the AI call fails | Matching on the same rules, in English or Kiswahili |

### Messages and reminders

All messages use English/Kiswahili templates from the design doc and are logged as the resident's inbox.

| Message | When |
| --- | --- |
| Welcome | After accepting the privacy notice |
| Collection reminder | About 18:00 the evening before and about 05:00 on collection day |
| Two-week nudge | No verified organics for 14 days (at most once a fortnight) |
| Thank you / impact | After every verified pickup: household and estate kg this month, estimated compost |
| Sorting tip, then warnings | After a flagged pickup: a tip the first time, a warning after that |
| Credits added, reward approved/rejected | After a credit run or a manager's decision |

`CHANNEL_MODE=simulator` (default) sends nothing outside the app. `CHANNEL_MODE=live` with Africa's
Talking credentials sends real SMS, including sign-in codes. Residents who turn reminders off, withdraw
consent or delete their data get nothing.

### QR stickers

Each liner's QR code links to `/l/<code>`: the household's resident lands in Ask Taka, a collector on
the pickup form, a manager in setup, and anyone else on the sign-in page.

## Quick start

Requires Node.js 20.9 or later.

```bash
git clone https://github.com/JacklineJepchumba/TakaSmart.git
cd TakaSmart
npm install
cp .env.example .env      # then set DATABASE_URL (see Database setup)
npm run db:migrate
npm run db:seed
npm run dev
```

Open http://localhost:3000 in a phone-sized window. Without `DATABASE_URL` the resident demo still works
on built-in data.

To sign in as the seeded manager with a password:

```bash
npm run staff:password -- manager@demo.local "a long password"
```

## Scripts

Run these from the repo root.

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the app in development mode |
| `npm run build` | Production build |
| `npm test` | Tests (credits, sorting, phone numbers, pickups, schedule, message channels) |
| `npm run typecheck` | Type-check all workspaces |
| `npm run db:migrate` | Apply migrations to your dev database |
| `npm run db:deploy` | Apply migrations only, for a hosted database |
| `npm run db:seed` | Draft rules, Demo Estate, 60 households, demo resident, collectors, manager, rewards (runs once) |
| `npm run staff:password -- <email> "<password>"` | Set a manager's password |

Every pull request runs the tests, type check and build on GitHub Actions.

## Hosting (Vercel + Supabase)

1. Create a Postgres database (Supabase or Neon) and run `npm run db:deploy` and `npm run db:seed` once
   against it (use the **session** pooler address, port 5432, for these commands).
2. Import the repo into Vercel with **Root Directory** `apps/web`.
3. Add the environment variables below. For `DATABASE_URL` on Vercel use the **transaction** pooler
   address (port 6543).
4. Two daily jobs are set in `apps/web/vercel.json` (evening reminders + nudges, morning reminders +
   photo clean-up). They only run when `CRON_SECRET` is set.
5. Production deploys apply new database migrations before building (the `vercel-build` script).
   Set `MIGRATE_DATABASE_URL` to the **session** pooler address (port 5432) for this. Preview deploys
   never migrate. Without the variable the deploy still goes out, with a warning in the build log.

| Variable | Needed for |
| --- | --- |
| `DATABASE_URL` | Everything except the built-in resident demo |
| `MIGRATE_DATABASE_URL` | Applying migrations on production deploys (session pooler, port 5432) |
| `SESSION_SECRET` | Signing sign-in cookies (long random string) |
| `CRON_SECRET` | Scheduled jobs (a different long random string) |
| `LLM_API_KEY`, `LLM_MODEL` | Claude answers and photo questions in Ask Taka (optional) |
| `CHANNEL_MODE`, `SMS_USERNAME`, `SMS_API_KEY`, `SMS_SENDER_ID` | Real SMS through Africa's Talking (optional) |
| `POOL_PCT`, `COMPOST_YIELD_LOW`, `COMPOST_YIELD_HIGH`, `PHOTO_RETENTION_DAYS` | Business settings (defaults 15, 0.15, 0.35, 30) |
| `DEMO_RESIDENT_PHONE`, `COLLECTOR_DEMO_PHONE`, `MANAGER_DEMO_EMAIL` | Accounts behind the demo buttons |

After pulling changes that touch `packages/db/prisma`, run `npm install` (regenerates the Prisma client)
and `npm run db:migrate`.

## Project layout

```
apps/web/                     Next.js app
  app/(app)/                  Phone-width screens: resident, collector, sign-in, welcome
  app/(app)/collect/          Collector app: route, scan, pickup form, saved, offline
  app/manage/                 Manager dashboard (wide), staff sign-in, QR sheet, CSV exports
  app/api/chat/               Ask Taka (Claude or rule-based, text or photo)
  app/api/collector/pickups/  Offline sync endpoint (idempotent)
  app/api/cron/               Evening and morning jobs
  app/api/photos/[id]/        Pickup photos, only for that household and its collectors
  app/l/[code]/               Liner QR links
  lib/                        Data access, sessions, sign-in codes, messages, reminders, credits,
                              reports, rules, translations (i18n.ts)
  proxy.ts                    Sends visitors without a session to sign-in
  public/sw.js                Service worker for collectors' offline mode
packages/core/                Business rules with tests: credits, sorting, phone numbers, weights,
                              liner codes, warning levels, reminder timing
packages/channels/            Message templates (EN/SW), simulator and Africa's Talking SMS
packages/db/                  Prisma 7 schema (21 tables), migrations, seed, staff passwords
config/brand.ts               Product name, single place to rename
docs/                         Documentation pack and open items
```

## Tech stack

Next.js 16 · React 19 · TypeScript · Tailwind CSS 4 · Prisma 7 + PostgreSQL · Anthropic SDK (Claude) ·
Africa's Talking SMS · Vercel Cron · Lucide icons · Plus Jakarta Sans · Vitest · GitHub Actions

## Roadmap

- [x] Architecture, database schema and credit model
- [x] Resident app with Ask Taka, English/Kiswahili, consent, settings and data deletion
- [x] Sign-in with phone codes, plus no-account demos for every role
- [x] Collector app: route, QR scan, weight, photo, contamination flags, offline sync
- [x] Messages: templates, reminders, nudges, impact and contamination messages, inbox
- [x] Credits, rewards and redemptions
- [x] Manager dashboard: overview, households, credit runs, rewards, reports, CSV, QR stickers, rules, setup
- [x] Automatic checks on every pull request

Decisions still waiting on TakaTaka are listed in [docs/OPEN_ITEMS.md](docs/OPEN_ITEMS.md).

## Key decisions

- Money is stored as integer KES cents and weight as integer grams.
- The credit ledger is append-only, enforced by a database trigger; payouts run once per estate and period.
- Pickups, reminders and credit runs are idempotent, so retries never double up.
- Credits: 15% of net compost revenue, shared by each household's verified kg. Flagged pickups don't count.
- Sorting mistakes get tips and warnings only, never surcharges.
- Privacy (Kenya Data Protection Act 2019): consent at first sign-in, minimal data, no phone numbers in
  exports, photos deleted after 30 days, withdrawal stops messages, residents can delete their data.
- No real resident data until real SMS and a published privacy notice are in place.
- `batch_id` is reserved for later compost-plant traceability.
