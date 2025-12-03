#!/bin/bash
# Script to fix missing costing_method column
# Run this inside the Docker container or locally if connected to the database

set -e

echo "🔧 Fixing missing costing_method column..."

# Check if we're in Docker or local
if [ -f /.dockerenv ] || [ -n "$DOCKER_CONTAINER" ]; then
    echo "Running inside Docker container..."
    npx prisma migrate deploy
else
    echo "Running locally..."
    # Check if column exists
    COLUMN_EXISTS=$(psql $DATABASE_URL -t -c "SELECT COUNT(*) FROM information_schema.columns WHERE table_name = 'products' AND column_name = 'costing_method';" 2>/dev/null || echo "0")
    
    if [ "$COLUMN_EXISTS" = "0" ] || [ -z "$COLUMN_EXISTS" ]; then
        echo "Column doesn't exist, applying migration..."
        npx prisma migrate deploy
    else
        echo "Column already exists, regenerating Prisma client..."
        npx prisma generate
    fi
fi

echo "✅ Done!"










