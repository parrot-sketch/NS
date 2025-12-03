#!/bin/bash
set -e

echo "🗄️  Setting up database in Docker..."

# Ensure services are running
echo "🐳 Ensuring Docker services are running..."
docker-compose up -d postgres redis

# Wait for PostgreSQL to be ready
echo "⏳ Waiting for PostgreSQL to be ready..."
until docker-compose exec -T postgres pg_isready -U postgres > /dev/null 2>&1; do
  echo "   Waiting for database..."
  sleep 2
done
echo "✅ PostgreSQL is ready!"

# Start backend container (if not running) for migrations
if ! docker-compose ps backend | grep -q "Up"; then
  echo "🚀 Starting backend container for migrations..."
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

echo ""
echo "✅ Database setup complete!"
echo ""
echo "📊 Migration status:"
docker-compose exec backend npx prisma migrate status

# Optional: Ask about seeding
read -p "Do you want to seed the database? (y/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
  echo "🌱 Seeding database..."
  docker-compose exec backend npm run prisma:seed || echo "⚠️  Seed script not found or failed"
fi

echo ""
echo "✅ Database is ready for use!"



















