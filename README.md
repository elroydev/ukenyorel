# Ukenyorel

This is a sample version of a live client project. It is a streaming support site with donations, live stream timers, a music player with copyright screening, and OBS overlays. Built as a portfolio project.

## Stack

- **Framework:** Next.js 16 (App Router), React 19, TypeScript
- **Styling:** Tailwind CSS 4, Google Fonts via `next/font`
- **Payments:** Stripe (Payment Intents, webhooks, Payment Element)
- **Data:** Upstash Redis (REST client) for donation totals, records, and config
- **Integrations:** Connecteam Chat API (OAuth client credentials), YouTube and SoundCloud embeds, an external copyright-detection API
- **Tooling:** ESLint 9, npm

## Getting started

```bash
npm install
cp .env.example .env.local   # fill in your own test-mode keys
npm run dev
```

Open http://localhost:3000.

To receive Stripe webhooks locally, run `npm run webhook` in a second terminal (requires the Stripe CLI).

## Project layout

- `src/app/` routes and route handlers (`app/api/*`)
- `src/components/` UI grouped by feature (donation, music, stream, showbuilder)
- `src/lib/` server-side clients for Stripe, Redis, Connecteam, and music metadata

## Notes

All credentials are read from environment variables and never committed. See `.env.example` for the full list.
