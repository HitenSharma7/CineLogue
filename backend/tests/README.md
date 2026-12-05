# Backend test suite

This suite is intentionally deterministic: it does not call Trakt, Clerk, or a live PostgreSQL database.

## Run

```bash
npm test
npm run typecheck
```

## Current coverage

- HTTP app contract: health/readiness, request IDs, security headers, JSON error contract, unknown routes.
- Trakt HTTP client: request headers/query construction, unsafe path rejection, 404, 420/5xx, 401/403, 429 + Retry-After, network/timeout failures, content type, malformed JSON, bounded response size.

## Test boundaries

- Provider calls are mocked at the network boundary; no real API key is needed.
- HTTP integration tests exercise the real Express app through Supertest.
- Database-backed repository tests must use an isolated disposable test database and must never point at a developer or production database.
- Authenticated route tests should mock verified Clerk identity and Prisma boundaries; never accept a user ID supplied by the client as proof of identity.

## Next coverage layers

1. Movie search/details/discovery service mapping and partial-failure behaviour.
2. Reviews API: validation, ownership, duplicate review, likes idempotency, pagination.
3. Social API: friendship state transitions, self-request rejection, duplicate requests, user isolation.
4. Profile bootstrap and privacy boundaries.
5. Prisma repository integration against an isolated PostgreSQL test database.
