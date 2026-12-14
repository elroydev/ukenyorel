# Ukenyorel

This is a sample version of a live client project. It is a streaming support site with donations, live stream timers, a music player with copyright screening, and OBS overlays. Built as a portfolio project.

## Stack

- **Framework:** Next.js 16 (App Router), React 19, TypeScript
- **Styling:** Tailwind CSS 4, Google Fonts via `next/font`
- **Payments:** Stripe (Payment Intents, webhooks, Payment Element)
- **Data:** Supabase (Postgres) for donation records, Upstash Redis for the running total, timer state, and mission-control config
- **Integrations:** Connecteam Chat API (OAuth client credentials), YouTube and SoundCloud embeds, an external copyright-detection API
- **Tooling:** ESLint 9, npm

## Getting started

```bash
npm install
cp .env.example .env.local   # fill in your own test-mode keys
npm run dev
```

Open http://localhost:3000.

Run `supabase/schema.sql` in the Supabase SQL editor to create the `donations` table.

To receive Stripe webhooks locally, run `npm run webhook` in a second terminal (requires the Stripe CLI).

## Project layout

- `src/app/` routes and route handlers (`app/api/*`)
- `src/components/` UI grouped by feature (donation, music, stream, showbuilder)
- `src/lib/` server-side clients for Stripe, Redis, Connecteam, and music metadata

## Notes

All credentials are read from environment variables and never committed. See `.env.example` for the full list.

Donations are credited to the running total in one atomic Redis script, so repeated Stripe webhook deliveries cannot double-count a payment. The Supabase row is upserted separately and is safe to repeat.

## Known shortcuts and limitations

- **Admin page** at `/ops-4f8c2b9e1d` has no login. It is reached by URL, by tapping the screen four times quickly (hold to open playlists instead), or with Ctrl/Cmd+Shift+Y. Its API routes `/api/mc-config`, `/api/timer-broadcast`, and `/api/timer-settings` are also unauthenticated. This is obscurity only; add real auth before using it anywhere public.
- **Playlist writes** require the `x-playlist-token` header to match `PLAYLIST_ADMIN_TOKEN`. If the variable is unset, writes are refused. Reads are public.
- **Keyboard shortcuts** (outside text fields): keys 1–4 play one-shot sounds, Ctrl/Cmd+Shift+U opens playlists, and Ctrl/Cmd+Shift+X opens the player.
