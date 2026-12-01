# 🔧 Local Development Setup - Fixed

Your backend had two issues that are now fixed:

## ✅ Fixed Issues

1. **Port 3000 conflict** - Killed the process that was blocking port 3000
2. **Redis URL** - Changed from `redis://redis:6379` (Docker) to `redis://localhost:6379` (Local)

---

## 🚀 Next Steps: Start Redis First

### Option A: Using Docker (Easiest)

**Terminal 1 - Start Redis in Docker:**
```bash
docker run -p 6379:6379 redis:7-alpine
```

This runs Redis on `localhost:6379` without needing to install it.

### Option B: Using Homebrew (macOS)

**Install Redis:**
```bash
brew install redis
```

**Terminal 1 - Start Redis:**
```bash
redis-server
```

---

## 🎯 Start Backend & Frontend

Once Redis is running, start your services:

### **Terminal 2 - Start Backend**
```bash
cd /Users/zaeem/Desktop/BookShelf/bookshelf-backend

npm run start:dev
```

Expected output:
```
✓ Port 3000 is free
✓ Connected to Redis (localhost:6379)
✓ All modules initialized
✓ Listening on port 3000
```

### **Terminal 3 - Start Frontend**
```bash
cd /Users/zaeem/Desktop/BookShelf/Front\ End/book-shelf

npm run dev
```

Expected output:
```
✓ compiled client and server successfully
✓ Ready on http://localhost:3001
```

---

## 📍 Access Your App

| Service | URL |
|---------|-----|
| **Frontend** | http://localhost:3001 |
| **Backend** | http://localhost:3000 |
| **Health Check** | http://localhost:3000/health |

---

## ✅ Verification Checklist

After starting everything, verify it works:

```bash
# Terminal 4 - Run these commands

# 1. Check Redis is running
redis-cli ping
# Expected: PONG

# 2. Check Backend is running
curl http://localhost:3000/health
# Expected: {"status":"ok","timestamp":"2024-..."}

# 3. Check Frontend is running
curl http://localhost:3001
# Expected: HTML response

# 4. Check Backend can connect to Redis
# Check the backend logs - should not show "ENOTFOUND redis"
```

---

## 🆘 If Something Goes Wrong

### Redis connection errors
```bash
# Check if Redis is actually running
redis-cli ping

# If not:
# - Using Docker: docker run -p 6379:6379 redis:7-alpine
# - Using Homebrew: redis-server
```

### Port 3000 still in use
```bash
# Find what's using it
lsof -i :3000

# Kill the process
sudo kill -9 <PID>
```

### Backend won't start
```bash
# Check logs carefully - look for:
# - EADDRINUSE (port in use) - kill the process
# - ENOTFOUND redis (Redis not running) - start Redis
# - Database errors - check DATABASE_URL in .env
```

---

## 📝 Configuration Summary

**Backend .env** (now configured for local dev):
```env
REDIS_URL="redis://localhost:6379"       # ✓ Fixed for local
DATABASE_URL="postgresql://..."          # ✓ Supabase
PORT=3000                                # ✓ Local port
FRONTEND_URL="http://localhost:3001"     # ✓ Local frontend
```

**Frontend .env.local** (already correct):
```env
NEXT_PUBLIC_API_URL=http://localhost:3000  # ✓ Points to local backend
```

---

## 💡 Pro Tips

- **Keep Redis running in background:** Use `redis-server --daemonize yes`
- **Monitor all services:** Watch logs in separate terminals
- **Hot-reload enabled:** Backend and Frontend auto-refresh on code changes
- **Database migrations:** Run `npx prisma migrate dev` if needed

---

## 🎉 You're Ready!

1. Start Redis (Terminal 1)
2. Start Backend (Terminal 2)
3. Start Frontend (Terminal 3)
4. Open http://localhost:3001
5. Code and develop!
