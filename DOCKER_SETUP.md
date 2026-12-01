# BookShelf Docker & Local Development Setup

This guide explains how to run BookShelf using Docker containers and local development setup.

## Project Structure

```
BookShelf/
├── Front End/book-shelf/          # Next.js frontend (port 3001)
├── bookshelf-backend/              # NestJS backend (port 3000)
├── docker-compose.yml              # Production Docker setup
├── docker-compose.dev.yml          # Development Docker setup (hot-reload)
├── nginx.conf                       # Nginx reverse proxy config
└── .env                             # Docker environment variables
```

---

## Prerequisites

### System Requirements
- **Docker**: v20.10+ ([Install](https://docs.docker.com/get-docker/))
- **Docker Compose**: v2.0+ (included with Docker Desktop)
- **Node.js**: v22.0+ (for local development without Docker)
- **npm**: v10.0+

### Environment Files

Before running Docker or local development, ensure these files exist:

```bash
BookShelf/
├── .env                                    # Root env for Docker build args
├── bookshelf-backend/.env                  # Backend environment
└── Front End/book-shelf/.env.local         # Frontend environment
```

---

## 🚀 Quick Start: Docker (Production)

### Step 1: Build & Start All Containers

```bash
cd /Users/zaeem/Desktop/BookShelf

# Start all services (builds images, runs containers)
docker-compose up -d

# Monitor logs
docker-compose logs -f

# Stop all services
docker-compose down
```

### Step 2: Access the Application

- **Frontend**: http://localhost:3001
- **Backend API**: http://localhost:3000
- **Nginx Proxy**: http://localhost (port 80)
- **Redis**: localhost:6379

### Step 3: Health Checks

```bash
# Check all containers are running
docker-compose ps

# Test backend health
curl http://localhost:3000/health

# Test frontend health
curl http://localhost:3001

# Test through nginx
curl http://localhost/health
```
