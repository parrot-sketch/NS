#!/bin/bash
# Simple script to apply migration via RDS
# Requires: psql and jq installed

set -e

echo "🔧 Apply Location Transfers Migration via RDS"
echo "============================================="
echo ""

# Check dependencies
if ! command -v psql &> /dev/null; then
  echo "❌ psql is not installed"
  echo "   Install with: sudo apt-get install postgresql-client"
  exit 1
fi

if ! command -v jq &> /dev/null; then
  echo "❌ jq is not installed"
  echo "   Install with: sudo apt-get install jq"
  exit 1
fi

# Get connection details
SECRET_NAME="parrot-dev-db-credentials"
REGION="us-east-1"

echo "📋 Getting RDS connection details..."
SECRET_VALUE=$(aws secretsmanager get-secret-value \
  --secret-id "$SECRET_NAME" \
  --region "$REGION" \
  --query 'SecretString' \
  --output text)

DB_HOST=$(echo "$SECRET_VALUE" | jq -r '.host')
DB_PORT=$(echo "$SECRET_VALUE" | jq -r '.port // 5432')
DB_NAME=$(echo "$SECRET_VALUE" | jq -r '.database')
DB_USER=$(echo "$SECRET_VALUE" | jq -r '.username')
DB_PASSWORD=$(echo "$SECRET_VALUE" | jq -r '.password')

echo "✅ Connection details retrieved"
echo "   Host: $DB_HOST"
echo "   Database: $DB_NAME"
echo ""

echo "📋 Applying migration SQL..."
echo "   This will create the location_transfers tables (idempotent)"
echo ""

# Apply the SQL
PGPASSWORD="$DB_PASSWORD" psql \
  -h "$DB_HOST" \
  -p "$DB_PORT" \
  -U "$DB_USER" \
  -d "$DB_NAME" \
  -f scripts/apply-location-transfers-sql.txt

echo ""
echo "✅ Migration SQL applied!"
echo ""
echo "📊 Verifying tables exist..."
PGPASSWORD="$DB_PASSWORD" psql \
  -h "$DB_HOST" \
  -p "$DB_PORT" \
  -U "$DB_USER" \
  -d "$DB_NAME" \
  -c "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_name LIKE 'location_transfer%' ORDER BY table_name;"

echo ""
echo "⚠️  IMPORTANT: You still need to mark the migration as applied in Prisma"
echo "   Once ECS Exec works, run:"
echo "   npx prisma migrate resolve --applied 20251126150000_add_location_transfers"
echo ""
echo "   Or the next deployment will try to apply it again (though it's idempotent)"

