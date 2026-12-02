# 📚 BookShelf

**BookShelf** is a modern, full-stack social reading tracker and book discovery platform built with a warm editorial aesthetic. Designed as a clean monorepo, it lets readers organize their personal libraries, curate favorite books, track reading progress, write reviews, discover authors, and follow friends' reading activity in real time.

## ✨ Key Features

### 🎨 Warm Editorial Design System & Responsive UX

* **Editorial Palette & Typography**: Custom warm paper-and-ink design tokens (`globals.css`) paired with a cohesive root and client app shell (`layout.tsx`, `clientlayout.tsx`).

* **Responsive Navigation**: Adaptive desktop sidebars (`SideBar`, `RightSideBar`, `HomePageSideBar`), top `Navbar`, slide-out mobile drawer (`MobileMenu`), and centralized navigation definitions (`navItems.ts`).

* **Resilient Media & Feedback**: Graceful `BookCover` fallback handling for missing or broken cover images and an app-wide `Toast` notification system.

### 📖 Personal Library, Favorites & Reading Lists

* **Curated Favorites Shelf**: Dedicated `/favorites` view and interactive `FavoritePicker` modal backed by a relational `FavoriteBook` database model and Prisma schema migration (`npm run db:update`).

* **Want-to-Read Management**: Dedicated `/want-to-read` shelf (`WantToReadRow`, `WantToReadRemove`) for bookmarking upcoming reads.

* **Library & Progress Tracking**: Full `/library` management with `ContinueReadingCard`, `AddToLibraryModal`, `EntryMenu`, and inline status/progress actions (`BookActions`).

* **Reviews & Ratings**: Rich review creation and editing workflow via `ReviewModal` and backend review endpoints.

### 🔍 Smart Search & Discovery

* **Real-Time Typeahead**: Custom `useTypeAhead` hook powering responsive book and reader search (`BookSearchBox`, `BookSearchResults`, `BookResultCard`).

* **Reader & Author Discovery**: Search and follow other readers (`UserSearchRow`, `FollowButton`), browse `PopularAuthorsCard`, and explore personalized suggestions on `/recommendations` (`RecommendedBookCard`, `RecommendedRow`, `RecommendedSideCard`).

### 🔔 Social Activity Feed & Notifications

* **Live Reading Feed**: Track what friends are reading, rating, and reviewing on `/homepage` and `/activity` (`FriendActivityCard`, `FollowActivityRow`, `activity.ts`).

* **Deduplicated Notifications**: Real-time `NotificationDropdown` backed by a smart backend notification service with duplicate-event suppression and clean event emitters (`events.ts`).

* **User Profiles & Settings**: Customizable reader profiles with `ProfileAvatarModal`, `ProfileTabsView`, avatar helpers (`avatar.ts`), and account preferences on `/settings`.

### 🛠️ Backend API & Catalog Hygiene

* **Modular NestJS Architecture**: Dedicated modules for `books`, `reviews`, `activity-feed`, `notifications`, and `users` with unit test coverage (`*.spec.ts`).

* **Catalog Deduplication & Cleanup**: Built-in catalog deduplication and metadata cleanup utilities (`book-cleanup.ts`, `cleanup-books.ts`) to keep book records normalized and accurate.

## 🛠️ Tech Stack

| Layer | Technologies | 
| ----- | ----- | 
| **Frontend** | Next.js (App Router), React, TypeScript, Tailwind CSS | 
| **Backend** | NestJS, Node.js, TypeScript | 
| **Database & ORM** | PostgreSQL, Prisma ORM | 
| **Infrastructure** | Docker, Docker Compose, Nginx | 
| **Testing** | Jest (`*.spec.ts` unit test suites) | 

## 🚀 Getting Started

### Prerequisites

* **Node.js** `v18+` and **npm**

* **PostgreSQL** (or **Docker** & **Docker Compose**)

### Option 1: Run with Docker (Recommended)

Spin up the database, backend, frontend, and Nginx reverse proxy together:

```
chmod +x start-docker.sh
./start-docker.sh

```

Or via Docker Compose directly:

```
docker compose up --build

```

### Option 2: Run Locally Without Docker

1. **Configure Environment Variables**
   Create `.env` files inside `bookshelf-backend/` (e.g., `DATABASE_URL`, `JWT_SECRET`, `PORT`) and `book-shelf/` (e.g., `NEXT_PUBLIC_API_URL`).

2. **Start the Backend & Sync Database**

   ```
   cd bookshelf-backend
   npm install
   npm run db:update      # Applies Prisma migrations & generates Prisma Client
   npm run start:dev
   
   ```

3. **Start the Frontend**

   ```
   cd ../book-shelf
   npm install
   npm run dev
   
   ```

   *(Alternatively, run `./start-local.sh` from the repository root to launch both services together.)*

## 🧪 Running Tests & Maintenance Scripts

```
# Run backend unit tests (including book cleanup, notifications & user specs)
cd bookshelf-backend
npm test

# Run book catalog deduplication & metadata cleanup utility
npx ts-node scripts/cleanup-books.ts

```

## 📄 License

This project is open source and available under the [MIT License](LICENSE).