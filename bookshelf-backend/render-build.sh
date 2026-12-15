#!/usr/bin/env bash
# exit on error
set -o errexit

npm install --ignore-scripts
./node_modules/.bin/prisma generate
npm run build
./node_modules/.bin/prisma migrate deploy
