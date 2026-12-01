# Local Development Guide

## 🛠️ Local Development Setup

### Option A: Local Development with Docker (Recommended)

Runs services in Docker with hot-reload for code changes.

```bash
cd /Users/zaeem/Desktop/BookShelf

# Start all services with hot-reload
docker-compose -f docker-compose.dev.yml up -d

# View logs
docker-compose -f docker-compose.dev.yml logs -f

# Stop services
docker-compose -f docker-compose.dev.yml down
```

**Access Points:**
- Frontend: http://localhost:3001 (auto-refreshes on code changes)
- Backend: http://localhost:3000 (auto-reloads on code changes)
- Redis: localhost:6379

---

### Option B: Pure Local Development (No Docker)

Run everything locally on your machine.

#### Terminal 1: Start Redis

```bash
# Using Docker (recommended)
docker run -p 6379:6379 redis:7-alpine

# OR using Homebrew (macOS)
brew install redis
redis-server
```

#### Terminal 2: Start NestJS Backend

```bash
cd /Users/zaeem/Desktop/BookShelf/bookshelf-backend

# Update .env for local development
# Change: REDIS_URL="redis://localhost:6379"

npm install
npm run start:dev

# Backend runs on http://localhost:3000
```

#### Terminal 3: Start Next.js Frontend

```bash
cd /Users/zaeem/Desktop/BookShelf/Front\ End/book-shelf

# Update .env.local for local development
# Change: NEXT_PUBLIC_API_URL=http://localhost:3000

npm install
npm run dev

# Frontend runs on http://localhost:3001
```

**Access Points:**
- Frontend: http://localhost:3001
- Backend: http://localhost:3000
- Redis: localhost:6379

---

## 🔧 Configuration

### Backend .env (Local Development)

```env
# Database (Supabase PostgreSQL)
DATABASE_URL="postgresql://postgres.uwumjcjihgyawhrzcgrn:zaeem102sheikh@aws-1-ap-south-1.pooler.supabase.com:5432/postgres"

# Redis - Use localhost for local development
REDIS_URL="redis://localhost:6379"

# Application
PORT=3000
FRONTEND_URL="http://localhost:3001"
NODE_ENV="development"

# Keep other values same
JWT_SECRET="4d64a33c74ff77f0e43106a9ae8dd7c9915b4b4869b0ced67654c5e46216b3b3"
RESEND_API_KEY="re_your_resend_api_key_here"
PRH_API_KEY="qgyuq44c4hqyssnkwc4e6t53"
SUPABASE_URL="https://uwumjcjihgyawhrzcgrn.supabase.co"
```

### Frontend .env.local (Local Development)

```env
# Local development - API on localhost
NEXT_PUBLIC_API_URL=http://localhost:3000
NEXT_PUBLIC_PENGUIN_API_KEY=your_penguin_api_key_here

NEXT_PUBLIC_SUPABASE_URL="https://uwumjcjihgyawhrzcgrn.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="sb_publishable_e-p-s2EznezCwzhuqgLIiA_CnZIbfjM"
```

---

## 📊 Service Details

| Service | Local Port | Docker Port | Purpose |
|---------|-----------|-------------|---------|
| **Redis** | 6379 | 6379 | In-memory cache |
| **Backend** | 3000 | 3000 | NestJS API |
| **Frontend** | 3001 | 3001 | Next.js App |
| **Nginx** | 80 | 80 | Reverse proxy (Docker only) |

---

## 🔍 Troubleshooting

### Port already in use

```bash
# Find what's using the port
lsof -i :3000
lsof -i :3001
lsof -i :6379

# Kill the process
sudo kill -9 <PID>
```

### Redis connection failed

```bash
# Check Redis is running
redis-cli ping

# Should output: PONG
```

### Frontend can't reach backend

```bash
# Verify NEXT_PUBLIC_API_URL is correct in .env.local
cat /Users/zaeem/Desktop/BookShelf/Front\ End/book-shelf/.env.local

# Should show: NEXT_PUBLIC_API_URL=http://localhost:3000
```

### Backend won't start

```bash
# Check database connection
psql $DATABASE_URL -c "SELECT version();"

# If fails, verify DATABASE_URL in .env
# Should match your Supabase connection string
```

---

## 📝 Common Tasks

### Run database migrations

```bash
# In backend directory
cd /Users/zaeem/Desktop/BookShelf/bookshelf-backend

# Run migrations
npx prisma migrate deploy

# Seed database
npx prisma db seed

# View database schema
npx prisma studio
```

### Clear Redis cache

```bash
redis-cli FLUSHALL
```

### View logs

```bash
# Backend
npm run start:dev

# Frontend
npm run dev

# Check console output directly in terminal
```

### Debug API calls

```bash
# Test auth endpoint
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password"}'

# Test health
curl http://localhost:3000/health
```
