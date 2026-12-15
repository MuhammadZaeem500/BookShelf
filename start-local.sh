#!/bin/bash
# BookShelf Local Development Startup Script
# Starts all services locally without Docker

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
FRONTEND_DIR="$SCRIPT_DIR/book-shelf"
BACKEND_DIR="$SCRIPT_DIR/bookshelf-backend"

echo "🚀 BookShelf Local Development Setup"
echo ""

# Check Redis
echo "📍 Checking Redis..."
if ! command -v redis-cli &> /dev/null; then
    echo "⚠️  Redis not found. Install with: brew install redis"
    echo "   Or run: docker run -p 6379:6379 redis:7-alpine"
    exit 1
fi

# Check Redis is running
if ! redis-cli ping &> /dev/null; then
    echo "⚠️  Redis is not running!"
    echo "Start Redis with: redis-server"
    exit 1
fi
echo "✅ Redis is running on port 6379"
echo ""

# Update backend .env for local development
echo "🔧 Configuring backend..."
if grep -q "REDIS_URL=\"redis://redis:6379\"" "$BACKEND_DIR/.env"; then
    sed -i '' 's/REDIS_URL="redis:\/\/redis:6379"/REDIS_URL="redis:\/\/localhost:6379"/' "$BACKEND_DIR/.env"
    echo "✅ Updated REDIS_URL to localhost:6379"
fi

# Update frontend .env for local development
echo "🔧 Configuring frontend..."
# The local backend (npm run start:dev) serves plain HTTP with no TLS, so the
# loopback URL stays http://. Plain HTTP is only allowed for loopback hosts
# (localhost / 127.0.0.1); any other API URL must use https://.
LOCAL_API_URL="${LOCAL_API_URL:-http://localhost:3000}" # NOSONAR shell:S5332 - loopback only, backend has no TLS locally
case "$LOCAL_API_URL" in
    https://*) ;;
    http://localhost:*|http://localhost/*|http://127.0.0.1:*|http://127.0.0.1/*) ;;
    *)
        echo "❌ LOCAL_API_URL must use https:// or a loopback http:// URL (localhost/127.0.0.1)."
        exit 1
        ;;
esac
if grep -Eq "^NEXT_PUBLIC_API_URL=.*backend:3000" "$FRONTEND_DIR/.env.local"; then
    sed -i '' -E "s|^NEXT_PUBLIC_API_URL=.*backend:3000|NEXT_PUBLIC_API_URL=$LOCAL_API_URL|" "$FRONTEND_DIR/.env.local"
    echo "✅ Updated NEXT_PUBLIC_API_URL to $LOCAL_API_URL"
fi

echo ""
echo "📦 Installing dependencies..."
echo ""

# Backend
echo "Installing backend dependencies..."
cd "$BACKEND_DIR"
npm install --quiet --ignore-scripts

# Frontend
echo "Installing frontend dependencies..."
cd "$FRONTEND_DIR"
npm install --quiet --ignore-scripts

echo ""
echo "✅ All dependencies installed!"
echo ""
echo "🎯 Ready to start!"
echo ""
echo "Start services in separate terminals:"
echo ""
echo "Terminal 1 - Backend:"
echo "  cd '$BACKEND_DIR'"
echo "  npm run start:dev"
echo ""
echo "Terminal 2 - Frontend:"
echo "  cd '$FRONTEND_DIR'"
echo "  npm run dev"
echo ""
echo "Then open:"
echo "  🌐 Frontend: http://localhost:3001"
echo "  🔌 Backend:  http://localhost:3000"
echo ""
