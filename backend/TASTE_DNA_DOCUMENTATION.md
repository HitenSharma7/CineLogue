
# CineLogue — Taste DNA V1 Documentation

## 1. Overview

Taste DNA is CineLogue's deterministic entertainment-personality system.

It analyses a user's recorded viewing activity, ratings, reviews and active watchlist entries to produce a structured representation of their entertainment preferences.

The system generates:

- A primary cinematic archetype and optional secondary archetype.
- Rating personality.
- Genre preference distribution.
- Viewing and engagement statistics.
- Public/private profile visibility.

Taste DNA V1 is calculated dynamically from PostgreSQL records. It does not maintain a separate snapshot or Taste DNA database table.

## 2. Technology and architecture

- Frontend: React Native, Expo and TypeScript.
- Backend: Node.js, Express 5 and TypeScript.
- Database: PostgreSQL on Neon.
- ORM: Prisma 7 with PostgreSQL adapter.
- Authentication: Clerk.
- Validation: Zod.
- Testing: Vitest and Supertest.

Backend module:

`src/modules/taste-dna/`

The module follows the existing repository, service, controller and routes architecture.

Main files:

- `taste-dna.repository.ts`
- `taste-dna.calculator.ts`
- `taste-dna.archetype.ts`
- `taste-dna.personality.ts`
- `taste-dna.service.ts`
- `taste-dna.controller.ts`
- `taste-dna.routes.ts`
- `taste-dna.validation.ts`
- `taste-dna.types.ts`

## 3. Database requirements

Taste DNA reuses existing database models:

- User
- MediaItem
- Genre
- MediaItemGenre
- WatchHistory
- Rating
- Review
- Watchlist

The only Taste DNA-specific schema addition in V1 is:

`User.tasteDnaPublic Boolean @default(true)`

This setting controls public visibility.

Migration:

`20261205181210_add_taste_dna_privacy`

The migration was applied successfully using Prisma Migrate.

The database schema was verified using Prisma migration status and Neon SQL Editor.

No additional Taste DNA tables or stored calculation snapshots are required.

## 4. Data collection

Taste DNA reads four activity sources:

| Activity | Base engagement points |
|---|---:|
| Completed watch | 5 |
| Rating | 3 |
| Review | 2 |
| Active watchlist entry | 1 |

Repeated watches receive a limited bonus.

Watch engagement:

- No watch: 0 points.
- One watch: 5 points.
- Two watches: 6 points.
- Three or more watches: 7 points.

Each activity contributes once per title, except repeated watches, which follow the capped rule.

Maximum engagement score per title: 10.

The final title engagement score is:

`min(watch + rating + review + watchlist, 10)`

## 5. Genre preference calculation

Genre engagement is calculated using the associated Genre records of each MediaItem.

A title's engagement score is divided equally among its associated genres.

For example, a title with an engagement score of 10 and two genres contributes 5 points to each genre.

Genre percentages are calculated as:

`genre score / total genre engagement × 100`

The API returns the top five genres.

Percentages are calculated against all genre engagement before limiting the response to five genres. Consequently, the displayed top five percentages do not necessarily total 100%.

Titles without genre associations remain eligible for other statistics but do not contribute to genre preference calculations.

## 6. Cinematic archetypes

Taste DNA V1 supports eight archetypes:

1. Mind Bender
2. Cinephile
3. Visionary
4. Dark Observer
5. Heart Collector
6. World Explorer
7. Adventurer
8. Nostalgic Soul

### Eligibility

At least five distinct watched or rated titles are required for definitive classification.

Reviews and watchlist entries alone do not qualify.

Below the threshold, the result is:

`BUILDING_DNA`

### Scoring

Archetypes use a deterministic genre-affinity matrix.

Base score:

`sum(genre percentage × archetype affinity / 3)`

Affinity values range from 0 to 3.

Additional scoring:

- Cinephile: genre diversity bonus.
- World Explorer: genre diversity bonus.
- Nostalgic Soul: release-year-based nostalgia bonus.

A meaningful genre has at least 5% of total genre engagement.

Diversity bonus:

- One point per meaningfully engaged genre.
- Maximum bonus: 10 points.
- Applied only to Cinephile and World Explorer.

Nostalgia bonus:

- Based on the percentage of eligible titles released at least ten years before the supplied reference year.
- Scaled to a maximum of 10 points.

Final score is capped at 100.

The reference year is supplied to the calculation function rather than being embedded inside the pure calculation logic.

### Confidence

| Confidence | Requirement |
|---|---|
| HIGH | At least 20 eligible titles and a score margin of at least 10 |
| MEDIUM | At least 10 eligible titles and a score margin of at least 5 |
| LOW | Otherwise |

A secondary archetype is returned when its score is within 10 points of the primary archetype.

Classification is deterministic, including tie-breaking.

## 7. Rating personality

Four rating personalities are supported:

- Generous Rater
- Balanced Critic
- Harsh Critic
- Selective Viewer

At least five distinct rated titles are required for definitive classification.

| Personality | Rule |
|---|---|
| Generous Rater | Average rating >= 4.0 |
| Balanced Critic | Average rating > 2.5 and < 4.0 |
| Harsh Critic | Average rating <= 2.5 |
| Selective Viewer | At least 10 distinct watched titles and rating coverage <= 40% |

Selective Viewer classification takes priority over average-rating classifications.

Rating coverage:

`ratings on watched titles / distinct watched titles × 100`

Ratings are deduplicated by media item before calculating the average.

Below the minimum rating threshold, the result is:

`BUILDING_PROFILE`

## 8. Statistics

The statistics calculation includes:

- Unique watched titles.
- Movies watched.
- Series watched.
- Total recorded watches.
- Rated titles.
- Reviewed titles.
- Active watchlist titles.
- Average rating.
- Most engaged genre.

Watched titles are counted using distinct WatchHistory media items.

Total watches use the sum of recorded watch counts.

Ratings, reviews and watchlist entries are not treated as completed watches.

## 9. API endpoints

All endpoints are mounted under:

`/api/v1/taste-dna`

### GET /me

Returns the authenticated user's complete Taste DNA profile.

Authentication required.

Response structure:

- Profile identity and privacy setting.
- Overall DNA status.
- Archetype classification.
- Rating personality.
- Top genre preferences.
- Viewing statistics.

### GET /me/stats

Returns the authenticated user's statistics.

Authentication required.

### GET /users/:username

Returns another user's Taste DNA profile.

Public access is allowed when the profile is public.

A user may also access their own private profile.

A private profile requested by another user returns:

`404 TASTE_DNA_NOT_FOUND`

### PATCH /me/privacy

Updates the authenticated user's Taste DNA visibility.

Authentication required.

Request:

`{ "tasteDnaPublic": false }`

The value must be a boolean.

Response:

`{ "success": true, "data": { "tasteDnaPublic": false } }`

## 10. Authentication and privacy

Clerk resolves the authenticated identity.

The backend uses the internal PostgreSQL User UUID stored in:

`res.locals.authenticatedUserId`

Protected endpoints explicitly require authentication.

The backend does not trust a user ID supplied by the client to identify the profile owner.

Public profile access respects `User.tasteDnaPublic`.

Private profiles are concealed from other users through a not-found response.

## 11. Error handling

Successful responses use:

`{ "success": true, "data": ... }`

Errors use the shared application error format:

`{ "success": false, "error": { "code": "...", "message": "..." } }`

Validation errors are handled through the shared Zod validation middleware.

The service uses application errors for missing users and inaccessible profiles.

## 12. Frontend integration

Frontend files:

- `src/type/tasteDna.ts`
- `src/services/tasteDnaService.ts`
- `src/hooks/useMyTasteDna.ts`
- `src/components/TasteDnaArchetypeCard.tsx`
- `src/components/TasteDnaInsightsCard.tsx`
- `src/components/TasteDnaGenreCard.tsx`
- `src/components/TasteDnaPrivacyCard.tsx`
- `src/screens/ProfileScreen.tsx`

The frontend obtains Clerk authentication tokens and passes them to protected API requests.

The profile screen displays:

1. Username.
2. Primary and secondary archetypes.
3. Classification confidence.
4. Rating personality.
5. Viewing statistics.
6. Genre preference distribution.
7. Taste DNA privacy control.

Loading, unauthenticated and error states are handled separately.

Privacy changes are reflected only after the backend confirms the update.

## 13. Testing and quality assurance

Taste DNA tests cover:

- Engagement normalization.
- Genre engagement and distribution.
- Statistics.
- Repository data access.
- Archetype eligibility and scoring.
- Archetype confidence and tie-breaking.
- Rating personality classification.
- Service-level privacy behaviour.
- API integration and validation.

Recorded verification:

- Taste DNA calculation and classification suites: 65 tests passed.
- Taste DNA integration suite: 11 tests passed.
- Taste DNA service suite: 7 tests passed.
- Full backend regression: 20 test files and 235 tests passed.
- Backend TypeScript compilation passed.
- Backend build passed.

These are the recorded results from the implementation workflow.

## 14. Known limitations

The Neon database was verified to contain zero user, media catalogue, genre, watch-history, rating, review and watchlist records at the time of the Taste DNA implementation.

Therefore, the system's calculation logic and API implementation are tested, but meaningful real-user Taste DNA results require actual persisted activity.

The existing catalogue provider and mapper retrieve and normalize provider data, but catalogue persistence is not yet fully wired into the application.

Consequently, this implementation does not claim that real viewing activity is already being collected through the complete application workflow.

Additional metadata such as original language, production country and popularity is not currently available in the mapped catalogue DTO. International-cinema and mainstream-versus-niche classifications are therefore not claimed as implemented.

## 15. Future scope

Potential future work:

- Complete catalogue persistence and activity ingestion.
- Connect viewing, rating, review and watchlist actions to PostgreSQL.
- Add broader media metadata where supported.
- Add Taste DNA matching as a future V2 feature.
- Extend public user-profile presentation.
- Validate the complete feature using real persisted user activity.

`GET /match/:username` is reserved for V2 and is not implemented in V1.

---

**Document status:** Taste DNA V1 implementation documentation.

**Important:** Historical database handover documents are retained separately. This document describes the later implemented Taste DNA feature and its known limitations.
