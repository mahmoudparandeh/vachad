#!/bin/sh
set -eu

echo "[entrypoint] Applying Prisma migrations..."
node dist/scripts/deployment-preflight.js
./node_modules/.bin/prisma migrate deploy

echo "[entrypoint] Starting application..."
exec "$@"
