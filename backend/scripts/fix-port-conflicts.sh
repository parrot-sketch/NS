#!/bin/bash
set -e

echo "🔍 Checking for port conflicts..."

# Check PostgreSQL port
if lsof -i :5432 >/dev/null 2>&1 || netstat -tuln 2>/dev/null | grep -q ":5432 " || ss -tuln 2>/dev/null | grep -q ":5432 "; then
  echo "⚠️  Port 5432 is already in use"
  echo "   Options:"
  echo "   1. Stop existing PostgreSQL service"
  echo "   2. Use alternative port (5433) - RECOMMENDED"
  echo ""
  read -p "Use alternative port 5433? (y/n) " -n 1 -r
  echo
  if [[ $REPLY =~ ^[Yy]$ ]]; then
    # Update docker-compose.yml
    sed -i 's/:5432/:5433/g' docker-compose.yml
    # Update .env
    if ! grep -q "POSTGRES_PORT=5433" .env; then
      echo "POSTGRES_PORT=5433" >> .env
    fi
    echo "✅ Updated to use port 5433"
  fi
fi

# Check Redis port
if lsof -i :6379 >/dev/null 2>&1 || netstat -tuln 2>/dev/null | grep -q ":6379 " || ss -tuln 2>/dev/null | grep -q ":6379 "; then
  echo "⚠️  Port 6379 is already in use"
  if ! grep -q "REDIS_PORT=6380" .env; then
    echo "REDIS_PORT=6380" >> .env
    sed -i 's/:6379/:6380/g' docker-compose.yml
    echo "✅ Updated Redis to use port 6380"
  fi
fi

# Check backend port
if lsof -i :3001 >/dev/null 2>&1 || netstat -tuln 2>/dev/null | grep -q ":3001 " || ss -tuln 2>/dev/null | grep -q ":3001 "; then
  echo "⚠️  Port 3001 is already in use"
  if ! grep -q "^PORT=3002" .env; then
    sed -i 's/^PORT=3001/PORT=3002/' .env || echo "PORT=3002" >> .env
    sed -i 's/:3001/:3002/g' docker-compose.yml
    echo "✅ Updated backend to use port 3002"
  fi
fi

echo ""
echo "✅ Port conflict check complete!"
echo "   Updated ports:"
echo "   - PostgreSQL: 5433"
echo "   - Redis: 6380"
echo "   - Backend: 3002"



















