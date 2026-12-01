#!/usr/bin/env zsh
set -euo pipefail

ROOT_DIR="/Users/zaeem/Desktop/BookShelf"
FRONTEND_DIR="$ROOT_DIR/Front End"
APP_DIR="$FRONTEND_DIR/book-shelf"
TRASH_DIR="$HOME/.Trash/bookshelf-cleanup-$(date +%Y%m%d-%H%M%S)"

# Set DRY_RUN=0 when you are ready to move the listed items to ~/.Trash
DRY_RUN="${DRY_RUN:-1}"

cd "$ROOT_DIR"

echo "=== 1. Verifying expected Docker & app layout ==="
for path in \
  "$ROOT_DIR/docker-compose.yml" \
  "$ROOT_DIR/nginx.conf" \
  "$ROOT_DIR/bookshelf-backend/Dockerfile" \
  "$APP_DIR/Dockerfile" \
  "$APP_DIR/package.json"
do
  if [ -e "$path" ]; then
    echo "  [OK] $path"
  else
    echo "  [MISSING] $path"
  fi
done

echo ""
echo "=== 2. Checking duplicate / stray items ==="
candidates=(
  "$APP_DIR/docker-compose.yml"
  "$FRONTEND_DIR/node_modules"
  "$FRONTEND_DIR/package.json"
  "$FRONTEND_DIR/package-lock.json"
)

found_any=0
for item in "${candidates[@]}"; do
  if [ -e "$item" ]; then
    found_any=1
    if [ "$DRY_RUN" = "1" ]; then
      echo "  [DRY RUN -> Trash] $item"
    else
      mkdir -p "$TRASH_DIR"
      mv "$item" "$TRASH_DIR/"
      echo "  [MOVED -> $TRASH_DIR] $item"
    fi
  fi
done

if [ "$found_any" = "0" ]; then
  echo "  No stray or duplicate items found."
fi

echo ""
echo "=== 3. Top-level directory overview ==="
ls -la "$ROOT_DIR"