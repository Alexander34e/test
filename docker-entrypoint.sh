#!/bin/sh
set -e

echo "Applying migrations..."
npx prisma migrate deploy

echo "Seeding (idempotent)..."
npx prisma db seed || true

echo "Starting app..."
exec node dist/main.js
