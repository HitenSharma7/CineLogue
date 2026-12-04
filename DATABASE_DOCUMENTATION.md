# CineLogue database schema handover

## Status

This package contains a proposed additive expansion of the current CineLogue Prisma schema.
It is prepared from the backend source archive and the existing initial migration.

**The new migration has NOT been applied to PostgreSQL.** Review it and back up the existing
`cinelogue` database before applying. The existing `20261108215828_init` migration is unchanged.

## Included files

- `prisma/schema.prisma` — proposed complete Prisma schema.
- `prisma/migrations/20261204210000_expand_cinelogue_schema/migration.sql` — additive SQL migration.
- `DATABASE_ERD.md` — relationship overview.
- `.env.example` — example configuration names (no credentials).

## Schema decisions represented

- `MediaProvider.TRAKT` is added. `REELDB` is retained for compatibility with any historical
  external identifiers; active discovery code in the supplied source uses Trakt.
- Genres are normalized by unique `Genre.slug`, linked through `MediaItemGenre`.
- One review per user/title; likes are represented by `ReviewLike`.
- One watch-history aggregate per user/title. Existing rows are consolidated: row count becomes
  `watchCount`, earliest timestamp becomes `firstWatchedAt`, latest becomes `lastWatchedAt`.
- Watchlist entries are retained with nullable `removedAt`.
- Media catalogue entries can be archived with nullable `archivedAt`.
- Catalogue synchronization state is persisted in `CatalogueCheckpoint`.
- `year` and `runtime` are optional metadata fields on `MediaItem`.

## Before applying

1. Confirm `DATABASE_URL` points to the intended local `cinelogue` database.
2. Take a PostgreSQL backup.
3. Review the SQL, especially the watch-history consolidation.
4. Ensure no other developer is applying migrations concurrently.
5. Apply only after explicit approval.

## Suggested local validation commands

Run from the backend directory:

```powershell
npx prisma validate
npx prisma migrate status
```

After the migration SQL is approved and applied, run:

```powershell
npx prisma generate
npx prisma migrate status
```

The SQL is supplied as a migration file so Prisma can record it in `_prisma_migrations`.
Do not run `prisma db push` for this handover; keep schema changes migration-controlled.

## Important implementation follow-ups

This is a database contract handover, not a claim that all database-backed application services
are implemented. The supplied backend still needs Prisma repository implementations, catalogue
persistence integration, Clerk identity mapping, and `/ready` database health verification.
Review routes also need to be mounted if they are not already mounted in the active source.

## Environment

Copy `.env.example` to `.env` and replace placeholders locally. Never share `.env`, database
passwords, or API secrets with collaborators. Share schema/migrations/documentation instead.
