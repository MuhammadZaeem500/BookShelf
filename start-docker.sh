#!/bin/bash
# BookShelf Docker Startup Script
# Usage: ./start-docker.sh [production|dev]

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

# Default to production
MODE="${1:-production}"

echo "🐳 BookShelf Docker Startup"
echo "Mode: $MODE"
echo ""

if [ "$MODE" = "dev" ] || [ "$MODE" = "development" ]; then
    echo "🚀 Starting development environment with hot-reload..."
    docker-compose -f docker-compose.dev.yml up -d
    
    echo ""
    echo "✅ Development environment started!"
    echo "📍 Frontend: http://localhost:3001"
    echo "📍 Backend:  http://localhost:3000"
    echo "📍 Redis:    localhost:6379"
    echo ""
    echo "📊 Watching logs (Ctrl+C to exit)..."
    docker-compose -f docker-compose.dev.yml logs -f
    
elif [ "$MODE" = "prod" ] || [ "$MODE" = "production" ]; then
    echo "🚀 Starting production environment..."
    docker-compose up -d
    
    echo ""
    echo "⏳ Waiting for services to be healthy..."
    sleep 10
    
    # Check health
    if docker-compose ps | grep -q "healthy"; then
        echo "✅ Production environment started!"
        echo "📍 Frontend: http://localhost:3001"
        echo "📍 Backend:  http://localhost:3000"
        echo "📍 Nginx:    http://localhost (port 80)"
        echo "📍 Redis:    localhost:6379"
        echo ""
        echo "📊 Service Status:"
        docker-compose ps
    else
        echo "⚠️  Services are starting up. Check status with: docker-compose ps"
        docker-compose logs -f
    fi
else
    echo "❌ Invalid mode: $MODE"
    echo "Usage: $0 [production|dev]"
    exit 1
fi
