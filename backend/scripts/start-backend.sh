#!/bin/bash
set -e

echo "🚀 Starting backend server..."

# Check if backend container exists
if docker ps -a | grep -q "medical-inventory-backend"; then
  echo "🔄 Restarting existing backend container..."
  docker start medical-inventory-backend
else
  echo "📦 Building backend image..."
  docker-compose build backend
  
  echo "🚀 Starting backend container..."
  docker-compose up -d backend || {
    echo "⚠️  Docker Compose failed, starting manually..."
    docker run -d \
      --name medical-inventory-backend \
      --network backend_medical-inventory-network \
      -p 3002:3001 \
      -e NODE_ENV=development \
      -e PORT=3001 \
      -e DATABASE_URL="postgresql://postgres:postgres@postgres:5432/medical_inventory?schema=public" \
      -e REDIS_HOST=redis \
      -e REDIS_PORT=6379 \
      -e JWT_SECRET="dev-jwt-secret-key-change-in-production-min-32-chars" \
      -e JWT_REFRESH_SECRET="dev-refresh-secret-key-change-in-production-min-32-chars" \
      -e CORS_ORIGINS="http://localhost:3000" \
      -v "$(pwd)/src:/app/src" \
      -v "$(pwd)/prisma:/app/prisma" \
      -v "$(pwd)/package.json:/app/package.json" \
      -v "$(pwd)/.env:/app/.env" \
      backend_backend \
      npm run start:dev
  }
fi

echo "⏳ Waiting for backend to start..."
sleep 5

echo "📊 Checking backend status..."
docker ps | grep backend || echo "⚠️  Backend container not running"

echo ""
echo "📝 View logs with:"
echo "   docker logs -f medical-inventory-backend"
echo ""
echo "🌐 Backend should be available at:"
echo "   http://localhost:3002"
echo "   http://localhost:3002/health"
echo "   http://localhost:3002/api-docs"



















