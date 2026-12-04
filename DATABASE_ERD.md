# CineLogue database ER overview

```mermaid
erDiagram
  User ||--o{ Watchlist : saves
  MediaItem ||--o{ Watchlist : appears_in
  User ||--o{ Rating : gives
  MediaItem ||--o{ Rating : receives
  User ||--o{ Review : writes
  MediaItem ||--o{ Review : has
  Review ||--o{ ReviewLike : receives
  User ||--o{ ReviewLike : gives
  User ||--o{ WatchHistory : records
  MediaItem ||--o{ WatchHistory : watched
  MediaItem ||--o{ ExternalMediaId : identified_by
  MediaItem ||--o{ MediaItemGenre : categorized
  Genre ||--o{ MediaItemGenre : classifies
  User ||--o{ Friendship : user_a
  User ||--o{ Friendship : user_b
  User ||--o{ Friendship : requester

  User {
    uuid id PK
    string clerkId UK
    string username UK
    string displayName
  }
  MediaItem {
    uuid id PK
    string title
    enum mediaType
    boolean isAnime
    int year
    int runtime
    datetime archivedAt
  }
  ExternalMediaId {
    uuid id PK
    uuid mediaItemId FK
    enum provider
    string externalId
  }
  Genre {
    uuid id PK
    string name
    string slug UK
  }
  MediaItemGenre {
    uuid mediaItemId PK,FK
    uuid genreId PK,FK
  }
  Watchlist {
    uuid id PK
    uuid userId FK
    uuid mediaItemId FK
    datetime addedAt
    datetime removedAt
  }
  Rating {
    uuid id PK
    uuid userId FK
    uuid mediaItemId FK
    decimal value
  }
  Review {
    uuid id PK
    uuid userId FK
    uuid mediaItemId FK
    string content
  }
  ReviewLike {
    uuid id PK
    uuid reviewId FK
    uuid userId FK
  }
  WatchHistory {
    uuid id PK
    uuid userId FK
    uuid mediaItemId FK
    int watchCount
    datetime firstWatchedAt
    datetime lastWatchedAt
  }
  Friendship {
    uuid id PK
    uuid userAId FK
    uuid userBId FK
    uuid requestedById FK
    enum status
  }
  CatalogueCheckpoint {
    string key PK
    string query
    enum mediaType
    int nextPage
    boolean completed
  }
```

`CatalogueCheckpoint` is a standalone synchronization-state table. `Vault` remains static and is
not represented in the relational schema at this stage.
