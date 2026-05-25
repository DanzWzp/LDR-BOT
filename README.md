# LoveSync Bot ð

All-in-one Telegram bot for long-distance couples. One bot serves exactly two
paired users (a "couple") linked via a pairing code, combining 9 features.

| # | Command | Feature | What it does |
|---|---------|---------|--------------|
| 0 | `/start` | Pairing & onboarding | Link two accounts via a 6-char code, then set name / timezone / city / anniversary |
| 1 | `/status` | LoveSync | Partner's local time, weather, current activity, latest mood, last update |
| 2 | `/diary` | CoupleDiary | Shared journal (text / photo / voice), "today", and "on this day" memories |
| 3 | `/miss` | MissYouMeter | Days of LDR, countdown to next meetup, stats, milestone celebrations |
| 4 | `/datenight` | DateNight | Movie picks, shared playlist, cook-together recipes, 2-player games |
| 5 | `/letter` | LoveLetter | Schedule a letter delivered on a future date |
| 6 | `/questions` | 36 Questions | Aron's 36 Questions + Deep Talk / Future / Fantasy decks, reveal after both answer |
| 7 | `/mood` | MoodShare | Share a 1â5 mood; nudges the partner when you're feeling low |
| 8 | `/timer` | TogetherTimer | Synced sleep / workout / study (Pomodoro) / meal timers |
| 9 | `/promise` | PromiseKeeper | Shared promises & goals with progress bars and weekly reminders |

Extra: `/settings` (language toggle, delete all data), `/help`, `/cancel` (abort a flow).

## Tech stack

Node.js 20+ Â· TypeScript (strict) Â· [grammY](https://grammy.dev) Â· PostgreSQL (Supabase) Â·
Prisma Â· node-cron Â· Supabase Storage Â· zod Â· luxon Â· pino Â· vitest Â· ESLint + Prettier.

## Project layout

```
src/
  bot.ts                  grammY bot: middleware pipeline + composers + error boundary
  index.ts                entry: bot + cron + HTTP health + graceful shutdown
  config/                 env (zod-validated) + constants
  db/                     prisma client singleton
  context.ts              shared grammY context + session types
  middleware/             auth (pairing guard), i18n (ID/EN), steps (flow router)
  services/               weather, storage, notify, scheduler
  utils/                  keyboards, format (HTML-safe rendering), logger
  data/                   recipes, games, comfort messages, question decks, fallback films
  features/<name>/        each feature: *.handler.ts + *.service.ts + *.test.ts
prisma/                   schema.prisma + seed.ts
```

## Environment variables

Copy `.env.example` to `.env` and fill it in. The app validates env at boot
(zod) and **fails fast** if anything required is missing.

| Variable | Required | Description |
|----------|----------|-------------|
| `BOT_TOKEN` | yes | Telegram bot token from @BotFather |
| `BOT_MODE` | no (default `polling`) | `polling` for dev, `webhook` for prod |
| `WEBHOOK_URL` | only if webhook | Public base URL (no trailing slash); webhook is served at `/webhook` |
| `DATABASE_URL` | yes | Supabase **pooled** connection string (port 6543) |
| `DIRECT_URL` | recommended | Supabase **direct** connection (port 5432), used for migrations |
| `SUPABASE_URL` | no | Enables diary photo/voice storage |
| `SUPABASE_SERVICE_KEY` | no | Supabase **service_role** key (not the anon key) |
| `SUPABASE_BUCKET` | no (default `lovesync-media`) | Private storage bucket name |
| `OPENWEATHER_API_KEY` | no | Enables weather in `/status` |
| `TMDB_API_KEY` | no | Enables live movie picks in `/datenight` (else uses seed list) |
| `SPOTIFY_CLIENT_ID` / `SPOTIFY_CLIENT_SECRET` | no | Reserved for future Spotify integration |
| `PORT` | no (default `3000`) | HTTP port for health/webhook |
| `NODE_ENV` | no (default `development`) | `development` \| `production` \| `test` |
| `LOG_LEVEL` | no (default `info`) | pino level |

Features without their optional keys **degrade gracefully** (weather hidden,
media falls back to text note, movies use the seed list).

## Local setup

```bash
npm install
cp .env.example .env          # then edit values
npx prisma migrate dev --name init
npm run prisma:seed           # validates the static content catalogue
npm run dev                   # starts in polling mode
```

In Telegram, both partners open the bot. One sends `/start` â **Generate code**;
the other sends `/start` â **Enter partner's code** and types it. After pairing,
each completes onboarding (name, timezone, city, anniversary). All commands unlock.

Set the command menu in @BotFather with `/setcommands`:

```
start - Mulai bot / pairing
status - Lihat status pasangan
diary - Jurnal bersama
miss - Hitung rindu & milestone
datenight - Ide kencan virtual
letter - Surat terjadwal
questions - Game pertanyaan dalam
mood - Berbagi suasana hati
timer - Timer aktivitas sinkron
promise - Janji & goals
settings - Pengaturan
help - Bantuan
```

## Scripts

| Script | Purpose |
|--------|---------|
| `npm run dev` | Run with hot reload (tsx) |
| `npm run build` | `prisma generate` + `tsc` to `dist/` |
| `npm start` | Run compiled `dist/index.js` |
| `npm run typecheck` | Type-check without emit |
| `npm test` | Run vitest once |
| `npm run lint` / `npm run format` | ESLint / Prettier |
| `npm run prisma:migrate` | Create/apply a dev migration |
| `npm run prisma:seed` | Validate the static seed catalogue |

## Deploy to Railway

1. Push to a **private** GitHub repo (data is intimate):
   ```bash
   git init && git add . && git commit -m "feat: initial lovesync bot"
   gh repo create lovesync-bot --private --source=. --push
   ```
2. Railway â **New Project** â **Deploy from GitHub repo**.
3. In **Variables**, paste your `.env` values, then set:
   - `BOT_MODE=webhook`
   - `NODE_ENV=production`
   - `WEBHOOK_URL=https://<your-app>.up.railway.app` (from Settings â Networking â Generate Domain)
4. Build command `npm run build`, start command `npm start`.
5. The bot calls `setWebhook` automatically on boot. Verify logs show
   `Bot started in webhook mode`, then message the bot.
6. Keep the service always-on (Railway Hobby plan) so cron jobs (letter
   delivery, reminders, milestones) keep running.

Healthcheck path: `/health`.

## How things fit together

- **Auth pipeline** (`src/bot.ts`): `session â loadUser â loadCouple â i18n â
  stepRouter â` unguarded composers (pairing, onboarding, settings, help) `â
  requirePaired â` the 9 feature composers `â` fallbacks.
- **Multi-step flows** (onboarding, diary write, letter, mood note, promise add,
  question answer, ...) are tracked in the session `step` and dispatched by
  `middleware/steps.ts`. `/cancel` aborts; any other command interrupts.
- **Cross-partner pushes** go through `services/notify.ts`, always localized to
  the recipient's language via `middleware/i18n.ts`.
- **Rendering** uses HTML parse mode; all dynamic/user content is escaped with
  `esc()` so it can never break message parsing.

## Notes & deviations

- The spec's `Promise` model is named **`CouplePromise`** (mapped to table
  `Promise`) to avoid shadowing JavaScript's global `Promise` type.
- Sessions and `/timer` countdowns live **in memory**; a restart loses in-flight
  flows and active timers (fine for short synced sessions). Persisted data
  (couples, diary, letters, answers, promises, milestones) is in Postgres.
- 36 Questions credit: Arthur Aron et al., "The Experimental Generation of
  Interpersonal Closeness" (1997).

## Security & privacy

This bot stores intimate data. Keep the repo private, restrict env access,
consider at-rest encryption for sensitive fields, back up the database
regularly, and use `/deletemydata` for the right-to-erasure flow.
