# `@repo/db`

Shared PostgreSQL and Drizzle workspace package for the ticketing platform.

## Responsibilities

- Own Drizzle configuration
- Expose the typed database client
- Centralize schema exports
- Provide a seed entry point

## Commands

```bash
pnpm --filter @repo/db db:generate
pnpm --filter @repo/db db:migrate
pnpm --filter @repo/db db:push
pnpm --filter @repo/db db:seed
```
