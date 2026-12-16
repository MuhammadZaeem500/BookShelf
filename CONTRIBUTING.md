# Contributing to BookShelf

Thanks for your interest in BookShelf. This repository is a monorepo:

- `book-shelf/`: the frontend (Next.js 16, React, TypeScript, Redux Toolkit + RTK Query, Tailwind CSS)
- `bookshelf-backend/`: the backend (NestJS, Prisma, PostgreSQL)

## Getting Started

1. **Fork and clone** the repository:

   ```bash
   git clone https://github.com/<your-username>/BookShelf.git
   cd BookShelf
   ```

2. **Create your local environment files** from the examples. Never commit these files.

   ```bash
   cp bookshelf-backend/.env.example bookshelf-backend/.env
   cp book-shelf/.env.example book-shelf/.env.local
   ```

   Fill in the values the examples mention, such as `DATABASE_URL` and `JWT_SECRET` in the backend. The local startup script expects Redis to run on `localhost:6379`.

3. **Install dependencies** in each project:

   ```bash
   cd bookshelf-backend && npm install
   cd ../book-shelf && npm install
   ```

4. **Set up the database** (PostgreSQL must be running):

   ```bash
   cd bookshelf-backend
   npx prisma migrate deploy
   npx prisma generate
   ```

   `npm run db:update` runs the same two steps.

5. **Start both servers**, each in its own terminal:

   ```bash
   # Terminal 1: backend
   cd bookshelf-backend && npm run start:dev

   # Terminal 2: frontend (http://localhost:3001)
   cd book-shelf && npm run dev
   ```

   `./start-local.sh` at the repository root checks for Redis and configures the local env files.

## Branches and Commits

- Create your branch from `main`. Use one of these prefixes:
  - `feat/<short-name>` for new features
  - `fix/<short-name>` for bug fixes
  - `docs/<short-name>` for documentation
- Keep each pull request focused on one issue. Separate unrelated changes into separate pull requests.
- Use [Conventional Commits](https://www.conventionalcommits.org/) with the affected area as the scope:
  - `feat(frontend): add half-star rating picker`
  - `fix(backend): return 404 for unknown shelf ids`

## Before You Open a Pull Request

Run these in **both** `book-shelf` and `bookshelf-backend`:

```bash
npm run build
npm run lint
```

Note that the backend's `npm run lint` runs ESLint with `--fix`, so it rewrites files. Review the diff before you commit.

Also check that:

- No `.env`, `.env.local`, or other secret files are staged. Run `git status` before you commit.
- The change does not break existing pages or API responses.
- For UI changes, you have checked the layout at mobile (375px), tablet, and desktop widths.

## Communication

Before you start a large change, such as a new feature, a schema change, or a refactor across several files, comment on the related issue or open one. This lets maintainers confirm the direction and stops two people from building the same thing.

For small fixes, you can open a pull request directly.

## Questions

Open an issue describing what you are trying to do. Include the steps you tried so we can help faster.
