# ecommerce-event-driven-microservices

`ecommerce-event-driven-microservices` is a real-time e-commerce microservices platform built around an event-driven architecture. The repository currently includes Phase 0/1 foundations, Phase 2 runnable app scaffolds, Phase 3 shared bootstrap conventions, Phase 4 authentication foundations, and Phase 5 catalog foundations.

## Current status

- Phase 0/1 baseline is in place: repository structure, workspace tooling, shared libraries, CI skeleton, and local Docker infrastructure.
- Phase 2 adds runnable `auth-service`, `api-gateway`, and `web` app scaffolds.
- Phase 3 standardizes request IDs, response envelopes, exception formatting, and structured request logging across backend services.
- Phase 4 adds Prisma + Postgres auth foundation (`register`, `login`, `refresh`, `logout`, `me`) with gateway proxies and a minimal web auth UI.
- Phase 5 adds `catalog-service` with MongoDB persistence, Kafka product events, gateway catalog proxies, and a web products panel.
- Business/domain logic is intentionally minimal at this stage.

## Tech stack

- `pnpm` workspaces + Turborepo
- TypeScript monorepo with shared `libs/config` and `libs/logger`
- NestJS services (`api-gateway`, `auth-service`)
- React + Vite frontend (`web`)
- Kafka, PostgreSQL, and MongoDB in Docker for local infrastructure

## Start local infrastructure

```bash
pnpm infra:up
pnpm infra:ps
pnpm infra:down
pnpm reset
```

## Run apps (Phase 2+3)

```bash
pnpm install
pnpm infra:up
pnpm --filter auth-service dev
pnpm --filter api-gateway dev
pnpm --filter web dev
```

Or run app dev tasks together:

```bash
pnpm dev
```

## Phase 4 setup (auth + Prisma)

```bash
pnpm infra:up
pnpm --filter auth-service prisma:generate
pnpm --filter auth-service prisma:migrate
pnpm --filter auth-service dev
pnpm --filter api-gateway dev
pnpm --filter web dev
```

## Phase 5 setup (catalog + Mongo + Kafka)

```bash
pnpm infra:up
pnpm --filter auth-service prisma:generate
pnpm --filter auth-service prisma:migrate
pnpm --filter auth-service dev
pnpm --filter catalog-service dev
pnpm --filter api-gateway dev
pnpm --filter web dev
```

Kafka broker note:
- Host machine clients should use `localhost:9092`.

## Phase 4 auth curl examples

Register:

```bash
curl -X POST http://localhost:4000/api/auth/register \
  -H "content-type: application/json" \
  -d "{\"email\":\"user@example.com\",\"password\":\"Password123\"}"
```

Login:

```bash
curl -X POST http://localhost:4000/api/auth/login \
  -H "content-type: application/json" \
  -d "{\"email\":\"user@example.com\",\"password\":\"Password123\"}"
```

`/me` (replace `<ACCESS_TOKEN>`):

```bash
curl http://localhost:4000/api/me \
  -H "authorization: Bearer <ACCESS_TOKEN>"
```

Refresh (replace `<REFRESH_TOKEN>`):

```bash
curl -X POST http://localhost:4000/api/auth/refresh \
  -H "content-type: application/json" \
  -d "{\"refreshToken\":\"<REFRESH_TOKEN>\"}"
```

Logout (replace `<REFRESH_TOKEN>`):

```bash
curl -X POST http://localhost:4000/api/auth/logout \
  -H "content-type: application/json" \
  -d "{\"refreshToken\":\"<REFRESH_TOKEN>\"}"
```

## Phase 5 catalog curl examples

List products (public):

```bash
curl http://localhost:4000/api/products
```

Create product (admin token required):

```bash
curl -X POST http://localhost:4000/api/products \
  -H "content-type: application/json" \
  -H "authorization: Bearer <ADMIN_ACCESS_TOKEN>" \
  -d "{\"name\":\"Gaming Mouse\",\"price\":2499}"
```

## Verification

- Kafka UI: [http://localhost:8080](http://localhost:8080)
- PostgreSQL: `localhost:5432`
- MongoDB: `localhost:27017`
- Host-based applications use Kafka at `localhost:9092`
- Containers on the Docker network use Kafka at `broker:29092`

## Phase 3 shared conventions

- Services read `x-request-id` from incoming headers or generate one when missing.
- Services always return `x-request-id` in response headers.
- Success responses use a standard envelope: `{ success: true, data, requestId }`.
- Error responses use a standard envelope: `{ success: false, error, requestId }`.
- Request lifecycle logs are structured JSON and include requestId.

Example request with caller-provided request ID:

```bash
curl -H "x-request-id: test123" http://localhost:4000/api/health
```

Expected success response shape:

```json
{
  "success": true,
  "data": {
    "service": "api-gateway",
    "status": "ok",
    "time": "2026-03-08T12:00:00.000Z"
  },
  "requestId": "test123"
}
```

Expected error response shape:

```json
{
  "success": false,
  "error": {
    "code": "HTTP_503",
    "message": "Auth service is unavailable."
  },
  "requestId": "test123"
}
```

## Troubleshooting

- Port conflicts: if ports `5432`, `27017`, `8080`, or `9092` are in use, stop the conflicting process or change host bindings.
- Kafka listeners: use `localhost:9092` from your host and `broker:29092` from containers.
- PostgreSQL `init.sql` not running: scripts in `docker-entrypoint-initdb.d` execute only on first DB initialization. Run `pnpm reset` to recreate volumes.

## Roadmap

- Phase 0: establish monorepo baseline and repo hygiene.
- Phase 1: stand up local infrastructure (PostgreSQL, MongoDB, Kafka KRaft, Kafka UI).
- Phase 2: scaffold runnable `api-gateway`, `auth-service`, and `web`.
- Phase 3: add shared bootstrap conventions (request IDs, response envelopes, exception handling, structured logs).
- Phase 4: implement auth foundation with Prisma-backed users, token lifecycle, gateway proxies, and web auth UI.
- Phase 5: implement catalog service with MongoDB, Kafka product events, and gateway/web catalog integration.
- Phase 6: implement order orchestration and cross-service coordination.
- Phase 7: add Elasticsearch-backed `search-service`.
- Phase 8: implement payment flows and failure recovery.
- Phase 9: add real-time push features.
- Phase 10: add observability, tracing, and dashboards.
- Phase 11: expand production deployment and CI/CD workflows.
- Phase 12: harden for scale, resilience, and release readiness.

## Contributing

Keep changes aligned with the current phase, preserve shared contracts, and prefer small scoped pull requests with clear docs updates.

## License

MIT
