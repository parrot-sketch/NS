#!/bin/bash

# Script to create HIMS migration in Docker
# This must be run interactively

set -e

echo "🗄️  Creating HIMS migration in Docker..."

cd /home/bkg/parrot/backend

# Ensure Docker containers are running
echo "🐳 Ensuring Docker containers are running..."
docker-compose up -d postgres redis

# Wait for database
echo "⏳ Waiting for database..."
sleep 3

# Generate Prisma Client first
echo "📦 Generating Prisma Client..."
docker-compose exec backend npx prisma generate

# Create migration (interactive - will prompt for migration name)
echo "🔄 Creating migration..."
echo "   Migration name will be: add_hims_models"
echo "   This will create the migration SQL file"
docker-compose exec -T backend npx prisma migrate dev --name add_hims_models --create-only <<EOF
add_hims_models
EOF

echo ""
echo "✅ Migration file created!"
echo ""
echo "📋 Next steps:"
echo "1. Review the migration SQL:"
echo "   cat prisma/migrations/[timestamp]_add_hims_models/migration.sql"
echo ""
echo "2. Apply migration in Docker:"
echo "   docker-compose exec backend npx prisma migrate deploy"
echo ""
echo "3. Or restart backend (migrations run automatically):"
echo "   docker-compose restart backend"

