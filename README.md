# 📚 BookShelf

**BookShelf** is a social reading tracker. Readers keep a shelf of what they want to read, are reading, and have finished, rate and review books in half-star steps, and follow friends' reading activity. It is a monorepo with a Next.js frontend and a NestJS API.

[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Redux Toolkit](https://img.shields.io/badge/Redux%20Toolkit-2-764ABC?logo=redux&logoColor=white)](https://redux-toolkit.js.org/)
[![NestJS](https://img.shields.io/badge/NestJS-11-E0234E?logo=nestjs&logoColor=white)](https://nestjs.com/)
[![Prisma](https://img.shields.io/badge/Prisma-5-2D3748?logo=prisma&logoColor=white)](https://www.prisma.io/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Redis](https://img.shields.io/badge/Redis%20%2F%20BullMQ-7-DC382D?logo=redis&logoColor=white)](https://docs.bullmq.io/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

## Features

- **Shelves:** Want to Read, Currently Reading, and Finished, with reading progress and a "date read" for older books.
- **Ratings and reviews:** whole and half-star ratings, with optional reviews of up to 500 characters.
- **Favorites:** pin books to your profile and share them as a card.
- **Social:** follow readers, send follow requests to private profiles, and see friends' activity. Private profiles show only a limited card to people who don't follow them.
- **Notifications:** a bell dropdown and a full page, with follow requests and reading updates.
- **Discovery:** book search with suggestions, trending searches, and recommendations.

## Tech stack

| Layer | Technologies |
| --- | --- |
| Frontend | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS, Redux Toolkit with RTK Query |
| Backend | NestJS 11, TypeScript, JWT authentication, BullMQ background jobs |
| Data | PostgreSQL, Prisma ORM, Redis (BullMQ job queue) |
| Tooling | Jest (backend), Vitest and React Testing Library (frontend), Docker, Docker Compose, Nginx |

## Repository layout

```
BookShelf/
├── book-shelf/            # Frontend (Next.js app)
│   ├── src/app/           # Routes (App Router)
│   ├── src/components/    # UI components, grouped by feature
│   ├── src/store/         # Redux store, RTK Query apiSlice, UI slice
│   └── src/test/          # Test setup and helpers
├── bookshelf-backend/     # Backend (NestJS API)
│   ├── src/<feature>/     # Modules: auth, books, users, friends, reviews, notifications, ...
│   ├── src/prisma/        # Prisma service and maintenance scripts
│   ├── prisma/            # Schema and migrations
│   └── test/              # End-to-end test config
├── docker-compose.yml     # Redis, API, frontend and Nginx (PostgreSQL comes from DATABASE_URL)
├── start-local.sh         # Local setup helper (checks Redis, installs dependencies)
├── CONTRIBUTING.md        # How to contribute
└── LICENSE
```

## Getting started

### Prerequisites

- Node.js 22 and npm
- A PostgreSQL database (set `DATABASE_URL`), and Redis 7 (or Docker)

### Option 1: Docker Compose

1. Create the backend and frontend environment files (see step 1 of the local setup below).
2. Make sure `DATABASE_URL` points at a running PostgreSQL database; Compose does not start one. From the repository root, run:

   ```bash
   docker compose up --build
   ```

   The frontend is on http://localhost:3001, the API on http://localhost:3000, and Nginx fronts both.

### Option 2: Run locally

1. **Create the environment files.** Copy the examples and fill in the values:

   ```bash
   cp bookshelf-backend/.env.example bookshelf-backend/.env
   cp book-shelf/.env.example book-shelf/.env.local
   ```

   The backend needs `DATABASE_URL` and `JWT_SECRET`. `REDIS_URL` is optional and defaults to `redis://localhost:6379`. The frontend needs `NEXT_PUBLIC_API_URL`.

2. **Start Redis**, for example with `redis-server`, or with `docker run -p 6379:6379 redis:7-alpine`.

3. **Install, migrate and start the backend:**

   ```bash
   cd bookshelf-backend
   npm install
   npm run db:update        # applies Prisma migrations and generates the client
   npm run start:dev        # http://localhost:3000
   ```

4. **Install and start the frontend** in a second terminal:

   ```bash
   cd book-shelf
   npm install
   npm run dev              # http://localhost:3001
   ```

`./start-local.sh` at the repository root checks that Redis is running and points the local env files at localhost, then installs dependencies.

## Running tests

Backend unit tests (Jest, all offline with mocked Prisma and providers):

```bash
cd bookshelf-backend
npm test                 # all specs
npm run test:cov         # with coverage
```

Frontend unit tests (Vitest, jsdom, React Testing Library):

```bash
cd book-shelf
npm test                 # run once
npm run test:watch       # watch mode
```

End-to-end backend tests need a running database and are run separately with `npm run test:e2e`.

## Build and lint

Run these in each project before opening a pull request:

```bash
cd bookshelf-backend && npm run build && npm run lint
cd book-shelf && npm run build && npm run lint
```

The backend's `npm run lint` runs ESLint with `--fix`, so review the changes it makes.

## Maintenance scripts

```bash
cd bookshelf-backend
npm run db:update        # apply migrations and regenerate the Prisma client
npm run cleanup:books    # catalogue deduplication and metadata cleanup
npm run import:prh       # import catalogue data from Penguin Random House
```

## Contributing

Contributions are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) for the local setup, branch and commit conventions, and the pre-pull-request checklist. For a large change, please open an issue first so the work isn't duplicated.

## License

BookShelf is released under the [MIT License](LICENSE).
