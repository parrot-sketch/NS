#!/bin/bash
set -e

echo "🔄 Running database migrations in Docker..."

# Check if backend container is running
if ! docker-compose ps backend | grep -q "Up"; then
  echo "⚠️  Backend container is not running. Starting it..."
  docker-compose up -d backend
  echo "⏳ Waiting for backend to be ready..."
  sleep 5
fi

# Generate Prisma Client
echo "📦 Generating Prisma Client..."
docker-compose exec backend npx prisma generate

# Run migrations
echo "🔄 Running database migrations..."
docker-compose exec backend npx prisma migrate deploy

echo "✅ Migrations completed successfully!"

# Optional: Show migration status
echo ""
echo "📊 Migration status:"
docker-compose exec backend npx prisma migrate status



















