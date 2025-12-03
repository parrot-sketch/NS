#!/bin/bash
set -e

echo "🔧 Setting up development environment..."

# Check if .env exists
if [ ! -f .env ]; then
  if [ -f .env.example ]; then
    echo "📝 Creating .env file from .env.example..."
    cp .env.example .env
    echo "✅ .env file created from .env.example"
    echo "⚠️  Please review .env and update if needed"
  else
    echo "⚠️  .env.example not found. Creating basic .env file..."
    cat > .env << EOF
NODE_ENV=development
PORT=3001
API_PREFIX=api
DATABASE_URL=postgresql://postgres:postgres@postgres:5432/medical_inventory?schema=public
REDIS_HOST=redis
REDIS_PORT=6379
JWT_SECRET=dev-jwt-secret-key-change-in-production-min-32-chars
JWT_EXPIRES_IN=15m
JWT_REFRESH_SECRET=dev-refresh-secret-key-change-in-production-min-32-chars
JWT_REFRESH_EXPIRES_IN=7d
CORS_ORIGINS=http://localhost:3000
LOG_LEVEL=debug
EOF
    echo "✅ Basic .env file created"
  fi
else
  echo "✅ .env file already exists"
fi

# Start Docker services
echo "🐳 Starting Docker services..."
docker-compose up -d postgres redis

# Wait for services to be ready
echo "⏳ Waiting for services to be ready..."
sleep 5

# Generate Prisma Client
echo "📦 Generating Prisma Client..."
npm run prisma:generate

# Run migrations
echo "🔄 Running database migrations..."
npm run prisma:migrate

# Seed database (optional)
read -p "Do you want to seed the database? (y/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
  echo "🌱 Seeding database..."
  npm run prisma:seed || echo "⚠️  Seed script not found"
fi

echo "✅ Development environment ready!"
echo ""
echo "To start the backend:"
echo "  npm run start:dev"
echo ""
echo "Or with Docker:"
echo "  docker-compose up backend"

