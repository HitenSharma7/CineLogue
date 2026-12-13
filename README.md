# 🎬 CineLogue

### Discover. Review. Connect.

**CineLogue** is a cross-platform social movie discovery and review platform built for people who love cinema. It combines movie discovery, personalized taste insights and social interactions into one experience.

Explore movies and TV shows, share your opinions, maintain your watchlist, track your viewing history and discover people who share your taste in entertainment.

---

## ✨ Features

### 🎥 Movie & TV Discovery
- Discover movies and TV shows.
- Explore trending and anticipated titles.
- Search for titles and explore detailed information.
- Browse genres, cast, crew, ratings and other metadata.
- View posters, backdrops and title details.

### ⭐ Ratings & Reviews
- Rate movies and TV shows.
- Write and manage reviews.
- Explore what other users think about a title.
- Build your own movie-review history.

### 📚 Personal Watch Management
- Maintain a personal watchlist.
- Track your viewing history.
- Keep your entertainment activity organized.

### 🧬 Taste DNA
- Generate a personalized representation of your entertainment preferences.
- Discover your most-engaged genres.
- Share your Taste DNA with others.
- Compare entertainment preferences through Taste Match.

### 👥 Social Experience
- Connect with other users through friendships.
- Explore user profiles.
- Discover shared entertainment interests.
- Stay updated through notifications.

---

## 🛠️ Tech Stack

| Layer | Technologies |
|---|---|
| Mobile Frontend | React Native, Expo |
| Language | TypeScript |
| Navigation | Expo Router, React Navigation |
| Styling | NativeWind, Tailwind CSS |
| Backend | Node.js, Express 5 |
| Authentication | Clerk |
| Database | PostgreSQL |
| ORM | Prisma |
| Validation | Zod |
| Movie Data Provider | Trakt API |
| Deployment | Render, Neon |
| Build & Distribution | Expo EAS |
| Development Tools | Git, GitHub, Postman |

---

## 🏗️ Architecture

CineLogue follows a client-server architecture.

```text
                 ┌──────────────────────┐
                 │    React Native      │
                 │    Expo Frontend     │
                 └──────────┬───────────┘
                            │
                     REST API Requests
                            │
                 ┌──────────▼───────────┐
                 │    Express Backend   │
                 │      TypeScript      │
                 └──────────┬───────────┘
                            │
             ┌──────────────┼──────────────┐
             │              │              │
      ┌──────▼─────┐ ┌──────▼──────┐ ┌─────▼──────┐
      │   Clerk    │ │ PostgreSQL  │ │  Trakt API │
      │    Auth    │ │   Prisma    │ │ Movie Data │
      └────────────┘ └─────────────┘ └────────────┘
```

**Request flow:**
1. The frontend communicates with the backend through REST APIs.
2. Clerk handles authentication and identity verification.
3. The backend processes application logic and database operations.
4. Prisma provides access to PostgreSQL.
5. Trakt supplies external movie and TV metadata.
6. The backend normalizes provider responses before returning data to the frontend.

The frontend does not communicate directly with Trakt using private provider credentials.

---

## 📂 Project Structure

```text
CineLogue/
│
├── frontend/
│   ├── src/
│   │   ├── app/          # Expo Router application
│   │   ├── components/   # Reusable UI components
│   │   ├── config/       # Application configuration
│   │   ├── constants/    # Shared constants
│   │   ├── hooks/        # Custom React hooks
│   │   ├── screens/     # Application screens
│   │   ├── services/    # API communication
│   │   ├── styles/      # Styling
│   │   ├── type/        # TypeScript types
│   │   └── utils/       # Utility functions
│   │
│   └── package.json
│
├── backend/
│   ├── prisma/           # Prisma schema and configuration
│   ├── src/
│   │   ├── config/       # Environment configuration
│   │   ├── integrations/ # External API integrations
│   │   ├── middleware/  # Authentication and middleware
│   │   ├── modules/     # Feature-based backend modules
│   │   ├── utils/       # Shared utilities
│   │   ├── app.ts       # Express application
│   │   └── server.ts    # Backend entry point
│   │
│   └── package.json
│
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites

Make sure you have the following installed:

- Node.js
- npm
- Git
- PostgreSQL
- Expo Go or Android Studio Emulator
- Clerk account
- Trakt API credentials

### 1. Clone the repository

```bash
git clone https://github.com/HitenSharma7/CineLogue.git

cd CineLogue
```

### 2. Set up the backend

```bash
cd backend

npm install
```

Create a `.env` file in the backend directory and configure the required database and service credentials.

Example configuration:

```env
NODE_ENV=development
PORT=5000

DATABASE_URL=your_postgresql_connection_string

CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
CLERK_SECRET_KEY=your_clerk_secret_key

TRAKT_CLIENT_ID=your_trakt_client_id
```

Configure Prisma and apply the database migrations using the project's Prisma configuration.

Start the backend:

```bash
npm run dev
```

The backend runs on:

```text
http://localhost:5000
```

### 3. Set up the frontend

Open another terminal:

```bash
cd frontend

npm install
```

Create a `.env` file in the frontend directory:

```env
EXPO_PUBLIC_API_URL=http://localhost:5000
```

For an Android emulator, the default API address is:

```text
http://10.0.2.2:5000
```

Start Expo:

```bash
npm start
```

Run on Android:

```bash
npm run android
```

Run on web:

```bash
npm run web
```

---

## 🔐 Security

- Authentication is handled through Clerk.
- Protected backend routes verify user identity.
- External API credentials remain on the backend.
- Environment variables are used for sensitive configuration.
- Request validation is handled using Zod.

**Never commit `.env` files, API secrets or private credentials to GitHub.**

---

## ☁️ Deployment

| Component | Platform |
|---|---|
| Backend API | Render |
| PostgreSQL Database | Neon |
| Mobile Builds | Expo EAS |

The backend is deployed separately from the mobile frontend, allowing each component to be developed and maintained independently.

---

## 🧑‍💻 Contributors

Built collaboratively by:

- **Hiten Sharma**
- **Dhruv Malhotra**
- **Armaandeep Singh**

---

## 🔮 Future Scope

- Enhanced movie and TV discovery.
- More personalized recommendations.
- Expanded social discovery and interactions.
- Improved Taste DNA and Taste Match experiences.
- Additional entertainment tracking and community features.

---
## 📄 License & Copyright

© 2026 CineLogue Contributors. All Rights Reserved.

CineLogue is a collaborative, proprietary software project developed and owned by its contributors.

All rights to the project's source code, application design, UI components, original assets, graphics, documentation and other original materials are reserved by their respective copyright holders.

No part of this repository may be copied, reproduced, modified, redistributed, published, sublicensed, commercially exploited or used to create derivative works without prior written authorization from the relevant copyright holders.

Access to this public repository does not grant any license or permission to reuse its contents.

For licensing, collaboration or permission requests, contact the project contributors.

**This repository is provided for viewing purposes only. All rights reserved.**
