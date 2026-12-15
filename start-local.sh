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
if grep -q "NEXT_PUBLIC_API_URL=http://backend:3000" "$FRONTEND_DIR/.env.local"; then
    sed -i '' 's|NEXT_PUBLIC_API_URL=http://backend:3000|NEXT_PUBLIC_API_URL=http://localhost:3000|' "$FRONTEND_DIR/.env.local"
    echo "✅ Updated NEXT_PUBLIC_API_URL to localhost:3000"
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
