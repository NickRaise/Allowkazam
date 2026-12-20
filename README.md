# Allowkazam

A developer API gateway: a proxy that sits in front of an existing API and manages access, rate limiting and request logging. Work in progress, built step by step.

## Current status

Built so far:

- Turborepo + pnpm monorepo.
- Local databases via Docker Compose (`infra/docker-compose.yml`): Postgres 16 and Redis 7, both with healthchecks, bound to `127.0.0.1` only. Postgres data persists in the `pgdata` volume.
- `apps/gateway`: minimal Fastify server (hello-world route only) on port 3001 (`apps/web` uses 3000). It is split into two files:
  - `src/app.ts` exports `buildApp(config)`, which creates and configures the Fastify instance without listening on a port. Tests use it with `app.inject()`.
  - `src/server.ts` is the entry point: it loads the config, calls `buildApp` and listens on `PORT`.
- Logging (`apps/gateway/src/lib/logger.ts`): Fastify's built-in pino logger. With `NODE_ENV=development` logs are pretty-printed by `pino-pretty`; in `production` they are plain JSON lines on stdout. The level comes from `LOG_LEVEL`. Every request logs `incoming request` and `request completed` lines tagged with `reqId`.
  - Secret redaction: the `authorization`, `x-api-key` and `cookie` headers are replaced with `[Redacted]` in any log line, whether the headers are the logged object itself or sit one or two levels down (for example `{ headers }`). Fastify's default request log does not include headers at all, so this is a safety net for code that logs headers by hand. Limits: names must be lowercase (Node lowercases incoming headers, so `request.headers` is covered; a hand-built `Authorization` key is not), and nothing deeper than two levels is covered. Always log through `request.log`, never `console.log`, which bypasses redaction.
- Request IDs (`apps/gateway/src/lib/request-id.ts`): if the caller sends an `X-Request-Id` matching `^[A-Za-z0-9._:-]{1,128}$`, the gateway uses it, so one ID can follow a request across systems; otherwise (missing or invalid) it generates a UUID. The ID is `request.id`, appears as `reqId` on every log line, and is returned in the `X-Request-Id` response header on every response, 404s included. Fastify's `requestIdHeader` option is off because it accepts any value without validation.
- Gateway dependencies installed for upcoming work, not yet used: `ioredis`, `@prisma/client` and (dev) `prisma`. `prisma` and `@prisma/client` are pinned to the same version (7.10.1). Their install scripts are allowed in `pnpm-workspace.yaml` (`allowBuilds`).
- Config loader (`apps/gateway/src/config.ts`): the one place that reads environment variables. Validates them with Zod at startup, prints every bad variable and exits with code 1 if any are invalid, and exports one typed `config` object. The validation logic lives in `load-config.ts` so it can be unit tested.
- ESLint in `@gw/gateway` and `@gw/shared`, using the shared `@repo/eslint-config/base` (lints `.js` and `.ts`).
- Vitest in `@gw/gateway` and `@gw/shared`. Tests (gateway): logger options, secret-header redaction (a real logger writing to an in-memory stream), request ID generation, and `buildApp` via `inject()` including request ID headers. `@gw/shared` has no tests yet; its `test` script passes with `--passWithNoTests`.
- `packages/shared` (`@gw/shared`): shared package, compiled with `tsc` to `dist/` and linked into the gateway as a `workspace:*` dependency. Currently exports only a placeholder constant; `zod` is installed for future schemas.

## Repo layout

| Path | Package | Purpose |
| --- | --- | --- |
| `apps/gateway` | `@gw/gateway` | Fastify server (proxy + admin routes) |
| `apps/web` | `web` | Next.js starter app from the template |
| `packages/shared` | `@gw/shared` | Shared code; consumed from its built `dist/` |
| `packages/eslint-config` | `@repo/eslint-config` | ESLint configs |
| `packages/typescript-config` | `@repo/typescript-config` | Base tsconfigs |

## Environment variables

Copy `apps/gateway/.env.example` to `apps/gateway/.env` (gitignored). The dev script loads it with Node's `--env-file`; in production the host provides real variables.

| Variable | Default | Notes |
| --- | --- | --- |
| `NODE_ENV` | `development` | `development` or `production` |
| `PORT` | `3001` | Gateway port |
| `LOG_LEVEL` | `info` | `error`, `warn`, `info` or `debug`. Output is pretty in `development`, JSON in `production` |
| `DATABASE_URL` | required | Postgres connection URL |
| `REDIS_URL` | required | Redis connection URL |

## Getting started

Requires Node 22+, pnpm and Docker.

```sh
pnpm install
pnpm db:up                            # start Postgres + Redis, waits until healthy
pnpm db:down                          # stop them (Postgres data is kept)
pnpm turbo run build                  # builds @gw/shared first, then the gateway
pnpm turbo run build --filter=@gw/gateway # one app (its dependencies build first)
pnpm --filter @gw/gateway dev             # run the gateway with tsx watch
pnpm lint                             # lint all packages (problems show as warnings)
pnpm check-types                      # type check all packages (tsc --noEmit)
pnpm test                             # run all tests once (vitest)
```

`@gw/shared` must be built (`dist/` present) before the gateway or Next.js can import it; `turbo run build` handles the order. While editing shared code, run `pnpm --filter @gw/shared dev` to rebuild on change.
