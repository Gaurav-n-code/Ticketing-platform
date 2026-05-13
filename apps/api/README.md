# API Application

ExpressJS backend for the ticketing platform monorepo.

## Responsibilities

- Own HTTP routing and middleware
- Consume `@repo/db`
- Validate environment variables
- Provide health checks and future business endpoints

## Scripts

```bash
pnpm --filter api dev
pnpm --filter api build
pnpm --filter api lint
pnpm --filter api test
```
