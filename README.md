# Event Ticketing Platform

A full-stack event ticketing platform with dynamic pricing, concurrency-safe booking, analytics, and a Turborepo monorepo architecture.

Ticket prices are calculated from three inputs:

- time until the event
- booking velocity in the last hour
- remaining inventory

The platform also prevents overselling by using PostgreSQL transactions with row-level locking during ticket booking.

## Project Overview

This repository contains:

- a Next.js 15 frontend built with the App Router
- an Express API written in TypeScript strict mode
- a shared Drizzle ORM database package
- PostgreSQL-backed booking, analytics, and pricing flows
- unit, integration, and concurrency test coverage

## Tech Stack

- Monorepo: Turborepo
- Package manager: pnpm
- Frontend: Next.js 15, React 19, App Router
- Backend: ExpressJS, TypeScript
- Database: PostgreSQL
- ORM: Drizzle ORM
- Validation: Zod
- Testing: Vitest
- Local container setup: Docker Compose

## Architecture

The monorepo is split into apps and shared packages:

- `apps/web`
  Next.js frontend with Server Components, Server Actions, and a small internal API client layer.

- `apps/api`
  Express backend with modular domains for events, bookings, analytics, seed, and pricing.

- `packages/db`
  Shared database schema, Drizzle config, client utilities, migrations, and seed helpers.

- `packages/ui`
  Shared UI components used by the frontend.

- `packages/eslint-config`
  Shared ESLint presets.

- `packages/typescript-config`
  Shared strict TypeScript base configs.

## Folder Structure

```text
.
├── apps
│   ├── api
│   │   ├── src
│   │   │   ├── analytics
│   │   │   ├── bookings
│   │   │   ├── config
│   │   │   ├── events
│   │   │   ├── pricing
│   │   │   ├── routes
│   │   │   ├── seed
│   │   │   ├── app.ts
│   │   │   └── server.ts
│   │   └── test
│   └── web
│       ├── app
│       ├── components
│       └── lib
├── packages
│   ├── db
│   │   ├── drizzle
│   │   └── src
│   ├── eslint-config
│   ├── typescript-config
│   └── ui
├── docker
│   └── postgres
├── Dockerfile
├── docker-compose.yml
└── turbo.json
```

## Quick Start

### Option 1: Docker Compose

This is the fastest local setup.

Run these commands from the repo root:

```bash
cp .env.example .env
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
docker compose up --build
```

That brings up:

- frontend: `http://localhost:3000`
- backend: `http://localhost:4000`
- postgres: `localhost:5432`

To stop the stack:

```bash
docker compose down
```

To reset the database volume:

```bash
docker compose down -v
```

### Option 2: Local Node + Postgres

Prerequisites:

- Node.js 18+ or 20+
- pnpm 9+
- PostgreSQL 14+

Setup in under 5 commands:

```bash
pnpm install
cp .env.example .env
cp apps/api/.env.example apps/api/.env && cp apps/web/.env.example apps/web/.env.local
pnpm --filter @repo/db db:push
pnpm dev
```

If you run tests that need the database, also create a test database and point `TEST_DATABASE_URL` to it.

## Installation Commands

From the repo root:

```bash
pnpm install
```

Useful workspace-specific installs are already captured in the committed lockfile, so you should not need manual package installation beyond `pnpm install`.

## Environment Variables

### Root `.env`

Create this locally from `.env.example`. It is used as a shared reference for local development:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000
INTERNAL_API_URL=http://localhost:4000
API_HOST=0.0.0.0
API_PORT=4000
NODE_ENV=development
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/ticketing_platform
TEST_DATABASE_URL=postgresql://postgres:postgres@localhost:5432/ticketing_platform_test
PRICING_TIME_WEIGHT=1
PRICING_DEMAND_WEIGHT=1
PRICING_INVENTORY_WEIGHT=1
WEB_APP_ORIGIN=http://localhost:3000
EVENTS_WRITE_API_KEY=local-events-api-key
SEED_API_KEY=local-seed-api-key
POSTGRES_DB=ticketing_platform
POSTGRES_TEST_DB=ticketing_platform_test
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres
POSTGRES_PORT=5432
```

### API env

Create this locally as `apps/api/.env` from `apps/api/.env.example`.

- `API_HOST`
- `API_PORT`
- `DATABASE_URL`
- `TEST_DATABASE_URL`
- `NODE_ENV`
- `PRICING_TIME_WEIGHT`
- `PRICING_DEMAND_WEIGHT`
- `PRICING_INVENTORY_WEIGHT`
- `WEB_APP_ORIGIN`
- `EVENTS_WRITE_API_KEY`
- `SEED_API_KEY`

### Web env

Create this locally as `apps/web/.env.local` from `apps/web/.env.example`.

- `NEXT_PUBLIC_API_URL`
  Browser-visible API base URL.

- `INTERNAL_API_URL`
  Server-side API base URL used by Server Components and Server Actions.
  In Docker this should point to the Compose service name, not `localhost`.

### DB env

Create this locally as `packages/db/.env` from `packages/db/.env.example`.

- `DATABASE_URL`

## Database Migrations

The shared database package lives in `packages/db`.

Generate SQL migrations:

```bash
pnpm --filter @repo/db db:generate
```

Apply schema changes with Drizzle push:

```bash
pnpm --filter @repo/db db:push
```

Run migrations:

```bash
pnpm --filter @repo/db db:migrate
```

Build the DB package:

```bash
pnpm --filter @repo/db build
```

## Seed Instructions

Seed via the DB package:

```bash
pnpm --filter @repo/db db:seed
```

Or seed through the API:

```bash
curl -X POST http://localhost:4000/api/seed \
  -H "x-api-key: local-seed-api-key"
```

The seed flow is idempotent and skips duplicate sample events.

## Run Commands

### Monorepo

```bash
pnpm dev
pnpm build
pnpm lint
pnpm test
pnpm typecheck
```

### API only

```bash
pnpm --filter api dev
pnpm --filter api build
pnpm --filter api lint
pnpm --filter api test
```

### Web only

```bash
pnpm --filter web dev
pnpm --filter web build
pnpm --filter web lint
```

### DB only

```bash
pnpm --filter @repo/db build
pnpm --filter @repo/db db:push
pnpm --filter @repo/db db:seed
```

## Test Commands

Run everything:

```bash
pnpm test
```

API tests only:

```bash
pnpm --filter api test
```

Pricing coverage:

```bash
pnpm --filter api test:coverage
```

Targeted test examples:

```bash
pnpm --filter api exec vitest run test/pricing
pnpm --filter api exec vitest run test/bookings/booking-flow.integration.test.ts
pnpm --filter api exec vitest run test/bookings/booking-api.concurrency.test.ts
```

Note:

- integration and concurrency tests require a reachable PostgreSQL test database
- `TEST_DATABASE_URL` should point to a dedicated test database

## API Documentation

All backend routes are mounted under `/api`.

### Health

- `GET /health`

### Events

- `GET /api/events`
  List upcoming events with current price and remaining inventory.

- `GET /api/events/:id`
  Get full event details plus pricing breakdown.

- `POST /api/events`
  Create an event.

Headers:

```http
x-api-key: <EVENTS_WRITE_API_KEY>
content-type: application/json
```

Example body:

```json
{
  "name": "Pune Product Meetup",
  "description": "Community event for product builders.",
  "venue": "The Mills",
  "eventDate": "2026-06-20T18:30:00.000Z",
  "totalTickets": 200,
  "basePrice": "999.00",
  "floorPrice": "799.00",
  "ceilingPrice": "1499.00"
}
```

### Bookings

- `POST /api/bookings`
  Create a booking using concurrency-safe transaction handling.

Example body:

```json
{
  "eventId": "event-uuid",
  "userEmail": "buyer@example.com",
  "quantity": 2
}
```

- `GET /api/bookings`
  Booking history lookup.

Query params:

- `userEmail` required
- `eventId` optional
- `bookingId` optional
- `page` optional
- `pageSize` optional

### Analytics

- `GET /api/analytics/events/:id`
  Event-level analytics: sold, remaining, occupancy, revenue, average ticket price, current dynamic price.

- `GET /api/analytics/summary`
  System-wide totals and top-selling event.

### Seed

- `POST /api/seed`

Headers:

```http
x-api-key: <SEED_API_KEY>
```

## Assumptions

- email address is the user identity for booking lookup
- `pricePaid` is stored as the per-ticket booked price snapshot
- event creation and seed endpoints use simple API-key protection
- live event pricing is recalculated at read time for event and booking views
- concurrency correctness is more important than maximum booking throughput for the same event row

## Troubleshooting

### API container starts but backend looks stuck in Docker

Make sure you are using the current `docker-compose.yml`. The API startup now uses a non-interactive Drizzle push command so it does not block waiting for terminal confirmation.

### Port `4000` is already in use

Find and stop the process:

```bash
lsof -nP -iTCP:4000 -sTCP:LISTEN
kill <PID>
```

Or change `API_PORT`.

### Port `3000` is already in use

Stop the existing frontend process or change the web port.

### Booking or integration tests fail with database connection errors

Check:

- PostgreSQL is running
- `DATABASE_URL` is correct
- `TEST_DATABASE_URL` points to a real test database
- the test DB schema has been applied with `pnpm --filter @repo/db db:push`

### Docker build fails during install

Rebuild cleanly:

```bash
docker compose down -v
docker compose up --build
```

### Frontend cannot reach backend in Docker

Use:

- `NEXT_PUBLIC_API_URL=http://localhost:4000`
- `INTERNAL_API_URL=http://api:4000`

The public URL is for the browser. The internal URL is for server-side fetches inside the web container.

## Notes

- `DESIGN.md` should explain pricing decisions, concurrency handling, architecture, and trade-offs.
- The root README is written for running the current implementation locally, not for the original assignment brief.
