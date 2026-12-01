# 🚀 BookShelf Quick Start Guide

## 5-Minute Setup

### Option 1: Docker (Recommended for Production)

```bash
cd /Users/zaeem/Desktop/BookShelf

# Start everything
./start-docker.sh production

# Access:
# - Frontend: http://localhost:3001
# - Backend: http://localhost:3000
# - Nginx: http://localhost
```

### Option 2: Docker with Hot-Reload (Recommended for Development)

```bash
cd /Users/zaeem/Desktop/BookShelf

# Start everything with auto-reload
./start-docker.sh dev

# Changes to code auto-refresh!
# - Frontend: http://localhost:3001
# - Backend: http://localhost:3000
```

### Option 3: Local Development (No Docker)

```bash
cd /Users/zaeem/Desktop/BookShelf

# Setup and show instructions
./start-local.sh

# Then follow the printed instructions to start:
# - Backend: npm run start:dev
# - Frontend: npm run dev
```

---

## 📋 Common Commands

### Docker

```bash
# Start services
docker-compose up -d

# Stop services
docker-compose down

# View logs
docker-compose logs -f backend
docker-compose logs -f frontend

# Restart a service
docker-compose restart backend

# Check health
docker-compose ps

# Access container shell
docker exec -it bookshelf-backend sh
```

### Local Development

```bash
# Backend
cd bookshelf-backend
npm run start:dev

# Frontend (in another terminal)
cd "Front End/book-shelf"
npm run dev

# Database migrations
cd bookshelf-backend
npx prisma migrate dev
npx prisma db seed
```

---

## 🔗 Access Points

| Service | URL | Purpose |
|---------|-----|---------|
| Frontend | http://localhost:3001 | Web app |
| Backend API | http://localhost:3000 | REST API |
| Nginx | http://localhost | Reverse proxy |
| Redis | localhost:6379 | Cache |
| Prisma Studio | (after `npx prisma studio`) | Database GUI |

---

## ⚙️ Configuration Files

| File | Purpose |
|------|---------|
| `.env` | Docker build variables |
| `bookshelf-backend/.env` | Backend config |
| `Front End/book-shelf/.env.local` | Frontend config |
| `docker-compose.yml` | Production setup |
| `docker-compose.dev.yml` | Development setup |
| `nginx.conf` | Reverse proxy config |

---

## 🆘 Troubleshooting

### Services won't start

```bash
# Check Docker is running
docker ps

# View detailed logs
docker-compose logs

# Rebuild images
docker-compose build --no-cache
```

### Port conflicts

```bash
# Check ports in use
lsof -i :3000
lsof -i :3001
lsof -i :6379

# Kill process
sudo kill -9 <PID>
```

### Redis connection error

```bash
# Check Redis is running
redis-cli ping

# Start if needed
docker run -p 6379:6379 redis:7-alpine
# OR
redis-server
```

### API not responding

```bash
# Test from container
docker exec bookshelf-frontend curl http://backend:3000/health

# Check environment variables
docker-compose exec backend env | grep REDIS_URL
```

---

## 📚 Full Guides

- **Docker Details**: See `DOCKER_SETUP.md`
- **Local Development**: See `DOCKER_SETUP_LOCAL.md`
- **API Documentation**: Check backend `/src` files
- **Frontend Components**: Check frontend `/src/app` files

---

## 🎯 Development Workflow

1. **Make code changes** → Changes auto-refresh (dev mode)
2. **Test locally** → Check http://localhost:3001
3. **Run tests** → `npm test` in respective directory
4. **Commit changes** → Push to repository
5. **Deploy** → Use production docker-compose

---

## 📞 Need Help?

1. Check logs: `docker-compose logs`
2. Verify environment files: `.env`, `.env.local`
3. Confirm ports are free: `lsof -i :<port>`
4. Test services individually:
   - Redis: `redis-cli ping`
   - Backend: `curl http://localhost:3000/health`
   - Frontend: `curl http://localhost:3001`
