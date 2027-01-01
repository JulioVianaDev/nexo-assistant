#!/bin/sh
set -e

echo "Waiting for database to be ready..."
while ! nc -z "$POSTGRES_HOST" "$POSTGRES_PORT"; do
  sleep 1
done
echo "Database is ready."

cd /app/apps/backend

echo "Running main database migrations (TypeORM)..."
node dist/infra/postgres-databases/run-migrations.js

echo "Running tenant database migrations (TypeORM)..."
node dist/infra/postgres-databases/run-tenant-migrations-all.js

echo "Starting NestJS application..."
exec node dist/main.js
