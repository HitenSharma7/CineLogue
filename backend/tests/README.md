# Backend test suite

The suite is deterministic by default: it does not call live Trakt or Clerk services and does not connect to a developer or production PostgreSQL database.

## Run

```bash
npm test
npm run typecheck
```

## Current coverage

- Express app contract: health/readiness, request IDs, security headers, malformed JSON, unknown routes.
- Trakt HTTP client: headers/query construction, unsafe path rejection, provider status mapping, rate limiting, network/timeout failures, invalid/oversized responses.
- Trakt service adapters: search and external-ID lookup, discovery endpoints and pagination, title details/credits endpoints, genre normalization and caching.
- Movies/reviews/users/social validation schemas, genre normalization, public DTO mappers and relationship-state mapping.
- Domain services: movie search/details/discovery orchestration, review ownership/not-found/pagination delegation, profile update conflict handling and stats/activity, social request transitions and self-action protection, Vault collection and unavailable-title behaviour.
- Image proxy: Trakt-host/path allowlisting, response type/size checks, cache hits, concurrent request coalescing and HTTP response headers.

## Test boundaries

- Provider network calls are mocked; no real API key is required.
- Express integration tests use Supertest against the real app.
- Service tests mock repositories and provider adapters to isolate business rules.
- Do not point tests at a developer or production database.
- Prisma repository integration tests must use a disposable, isolated PostgreSQL database.
- Clerk identity must be verified/mocked at the middleware boundary; never treat a client-supplied user ID as authentication.

## Remaining coverage work

1. Route-level integration tests for every Movies, Reviews, Users, Social, Vault and Auth endpoint, including authentication, authorization, validation and error contracts.
2. Prisma repository integration tests for reviews, users and social against an isolated PostgreSQL test database, including uniqueness races and transaction behaviour.
3. Catalogue sync tests for checkpoint resume, retries, pacing, concurrency, deduplication and failure-safe checkpointing.
4. Auth profile bootstrap tests for Clerk avatar verification, profile upsert, duplicate username and safe image URL handling.
5. Additional mapper edge cases for malformed provider payloads, credits and image URL filtering.

The suite is not considered production-verified until `npm test`, `npm run typecheck` and the isolated database integration suite pass in CI.
