#!/bin/bash
# Alternative: Apply migration directly to RDS if you have connection details
# This bypasses ECS Exec and connects directly to RDS

set -e

echo "🔧 Apply Location Transfers Migration via Direct RDS Connection"
echo "=============================================================="
echo ""

# Get RDS connection details from Secrets Manager
SECRET_NAME="parrot-dev-db-credentials"
REGION="us-east-1"

echo "📋 Getting RDS connection details from Secrets Manager..."
SECRET_VALUE=$(aws secretsmanager get-secret-value \
  --secret-id "$SECRET_NAME" \
  --region "$REGION" \
  --query 'SecretString' \
  --output text)

if [ -z "$SECRET_VALUE" ]; then
  echo "❌ Could not retrieve secret"
  exit 1
fi

# Parse JSON (requires jq)
if ! command -v jq &> /dev/null; then
  echo "❌ jq is required. Install with: sudo apt-get install jq"
  exit 1
fi

DB_HOST=$(echo "$SECRET_VALUE" | jq -r '.host')
DB_PORT=$(echo "$SECRET_VALUE" | jq -r '.port // 5432')
DB_NAME=$(echo "$SECRET_VALUE" | jq -r '.database')
DB_USER=$(echo "$SECRET_VALUE" | jq -r '.username')
DB_PASSWORD=$(echo "$SECRET_VALUE" | jq -r '.password')

echo "✅ Connection details retrieved"
echo "   Host: $DB_HOST"
echo "   Database: $DB_NAME"
echo ""

# Check if psql is available
if ! command -v psql &> /dev/null; then
  echo "❌ psql is not installed"
  echo "   Install with: sudo apt-get install postgresql-client"
  exit 1
fi

echo "📋 Applying migration SQL..."
echo "   This will create the location_transfers tables"
echo ""

# Apply the idempotent SQL
PGPASSWORD="$DB_PASSWORD" psql \
  -h "$DB_HOST" \
  -p "$DB_PORT" \
  -U "$DB_USER" \
  -d "$DB_NAME" \
  -f scripts/apply-location-transfers-sql.txt

echo ""
echo "✅ Migration applied!"
echo ""
echo "📊 Verifying tables..."
PGPASSWORD="$DB_PASSWORD" psql \
  -h "$DB_HOST" \
  -p "$DB_PORT" \
  -U "$DB_USER" \
  -d "$DB_NAME" \
  -c "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_name LIKE 'location_transfer%' ORDER BY table_name;"

echo ""
echo "📋 Next step: Mark the migration as applied in Prisma"
echo "   You'll need to enable ECS Exec on the service, or mark it manually in the _prisma_migrations table"

