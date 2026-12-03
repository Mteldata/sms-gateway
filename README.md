# TuraSMS — SMS Gateway for Developers

A Twilio / Termii-style SMS gateway built with **Next.js 16 (App Router) + TypeScript + Prisma**.
One REST API for sending SMS, API keys (test/live), bulk campaigns, templates, delivery-status
tracking, credit accounting and a full developer dashboard.

> **Demo mode:** the default provider is a built-in **simulator** — no real SMS is sent and no
> provider account is needed. Adapters for **Termii, Africa's Talking and Twilio** ship in the box;
> switch with a single env var.

## Features

- **REST API** — `POST /api/v1/sms` for single + bulk sends, `GET /api/v1/sms/:id` for delivery
  status, `GET /api/v1/sms` list, `GET /api/v1/balance`, `GET /api/v1/templates`, CORS enabled.
- **API keys** — `sk_live_…` / `sk_test_…` keys, shown once at creation, revocable from the dashboard.
- **Bulk & campaigns** — up to 500 recipients per request, per-recipient message rows, campaign
  summary (accepted / failed / charged).
- **Templates** — reusable bodies, live segment counting (GSM-7: 160/153, UCS-2: 70/67).
- **Delivery lifecycle** — `QUEUED → SENT → DELIVERED` (FAILED never charged). The simulator
  settles deliveries lazily, imitating delivery reports.
- **Credit accounting** — pay-per-segment pricing (default ₦1.50/segment), auto-deduction,
  `GET /api/v1/balance`.
- **Dashboard** — overview with 7-day chart, send form with live preview, bulk composer,
  templates CRUD, filterable message log, keys management, built-in API docs.
- **Auth** — email + password dashboard login (scrypt hashes, HMAC-signed HttpOnly session cookie).

## Demo credentials (seeded)

| What | Value |
| --- | --- |
| Dashboard login | `admin@turasms.dev` / `admin1234` |
| API key (demo) | printed by the seed script (`sk_live_…`) |

Change the admin credentials via `ADMIN_EMAIL` / `ADMIN_PASSWORD` env vars before seeding.

## Tech stack

Next.js 16 · React 19 · TypeScript 5 · Tailwind CSS 4 · shadcn/ui (New York) · Prisma ORM ·
recharts · next-themes · sonner · date-fns. Auth/session and password hashing use Node's built-in
`crypto` (scrypt + HMAC) — no extra auth dependency.

## Quickstart (local / sandbox demo)

```bash
bun install
bun run db:push     # create SQLite database (db/custom.db)
bun run seed        # admin user, credits, templates, demo traffic, demo API key
bun run dev         # http://localhost:3000
```

The SQLite database lives at `file:./db/custom.db` (see `.env`).

## Use Supabase (PostgreSQL)

1. Create a project at [supabase.com](https://supabase.com) → **Project Settings → Database**.
2. Copy the **connection string** (Session pooler / Direct connection) and the pooler URI.
3. Swap the Prisma schema and set env vars:

```bash
cp prisma/schema.supabase.prisma prisma/schema.prisma
```

```dotenv
DATABASE_URL="postgresql://postgres.<ref>:<password>@aws-0-<region>.pooler.supabase.com:6543/postgres"
DIRECT_URL="postgresql://postgres:<password>@db.<ref>.supabase.co:5432/postgres"
```

4. Push the schema and seed:

```bash
bunx prisma db push
bun run seed
```

Everything else (API, dashboard, credits) works unchanged.

## Deploy to Vercel

1. Push this repo to GitHub (or use the repo this README ships in).
2. On [vercel.com](https://vercel.com) → **Add New → Project → Import** the repo (framework is
   auto-detected as Next.js; `postinstall` runs `prisma generate`).
3. Add environment variables (Production + Preview):

   | Variable | Example / notes |
   | --- | --- |
   | `DATABASE_URL` | your Supabase pooler URL (required) |
   | `DIRECT_URL` | Supabase direct URL (required by `schema.supabase.prisma`) |
   | `AUTH_SECRET` | long random hex (`openssl rand -hex 32`) |
   | `ADMIN_EMAIL` / `ADMIN_PASSWORD` | dashboard login (set before first seed) |
   | `SMS_PROVIDER` | `simulation` (default) \| `termii` \| `africastalking` \| `twilio` |
   | `PRICE_PER_SEGMENT` | `1.5` |
   | `DEFAULT_SENDER_ID` | `TuraSMS` |
   | `TERMII_API_KEY` | if provider = termii |
   | `AT_USERNAME`, `AT_API_KEY` | if provider = africastalking |
   | `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM` | if provider = twilio |

4. Deploy. Then run the seed **once** against the production database (locally with the same
   `DATABASE_URL`: `bun run seed`) to create the admin user and credit balance.

> Note: Vercel's serverless filesystem is ephemeral — use Postgres (Supabase/Neon) in production,
> not the SQLite demo database.

## API quick reference

Base URL: `https://<your-deployment>` — all JSON, CORS enabled.

| Method | Path | Description |
| --- | --- | --- |
| POST | `/api/v1/sms` | Send SMS. `to` = string or array (max 500), `from`, `message` (`text`/`body` also accepted) |
| GET | `/api/v1/sms` | List messages (`?page=&limit=&status=`, limit ≤ 50) |
| GET | `/api/v1/sms/:id` | Single message delivery status |
| GET | `/api/v1/balance` | Credits, currency, pricing |
| GET | `/api/v1/templates` | List templates |
| GET | `/api/health` | Health + active provider |

```bash
curl -X POST https://your-app.vercel.app/api/v1/sms \
  -H "Authorization: Bearer sk_live_xxx" \
  -H "Content-Type: application/json" \
  -d '{"to": ["+2348012345678"], "from": "TuraSMS", "message": "Hello!"}'
```

Response: `{ ok, accepted, failed, charged, rejected[], data[] }` with per-message
`status / segments / cost / providerRef`. Errors return
`{ ok: false, error, code }` with codes like `MISSING_TO`, `UNAUTHENTICATED`, `KEY_REVOKED`,
`INSUFFICIENT_CREDITS`, `NOT_FOUND`.

Number formats: E.164 preferred; Nigerian local `080…` is auto-normalized to `+23480…`.
Invalid numbers are listed in `rejected` and never charged.

## Project structure

```
prisma/            schema.prisma (SQLite demo), schema.supabase.prisma (Postgres), seed.ts
src/app/api/v1/    public gateway API (sms, sms/:id, balance, templates)
src/app/api/auth/  login / logout / me (session cookie)
src/app/api/dashboard/  stats, send, messages, templates, keys, campaigns
src/lib/sms/       providers (simulation/termii/africastalking/twilio), service, segments, stats
src/components/gateway/  landing, login, dashboard shell + views (overview, send, bulk,
                   templates, messages, keys, docs)
```

## Security notes & roadmap

MVP keeps API-key tokens in the database in plaintext so the dashboard can display usage; for a
production launch store only hashes (like `sk_live_…` prefix + hash) and move to webhook-based
delivery reports. Roadmap: delivery-report webhooks, scheduled campaigns, contact lists, rate
limiting per key, multi-workspace accounts.
