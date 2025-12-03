#!/bin/bash
# Get RDS connection details from AWS Secrets Manager
# This allows direct connection to RDS if you have network access

set -e

SECRET_NAME="${SECRET_NAME:-parrot-dev-db-credentials}"
REGION="${AWS_REGION:-us-east-1}"

echo "🔍 Getting RDS Connection Details"
echo "================================="
echo "Secret: $SECRET_NAME"
echo "Region: $REGION"
echo ""

# Get secret value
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
if command -v jq &> /dev/null; then
  DB_HOST=$(echo "$SECRET_VALUE" | jq -r '.host')
  DB_PORT=$(echo "$SECRET_VALUE" | jq -r '.port // 5432')
  DB_NAME=$(echo "$SECRET_VALUE" | jq -r '.database')
  DB_USER=$(echo "$SECRET_VALUE" | jq -r '.username')
  DB_PASSWORD=$(echo "$SECRET_VALUE" | jq -r '.password')
  DATABASE_URL=$(echo "$SECRET_VALUE" | jq -r '.databaseUrl')
  
  echo "✅ Connection Details:"
  echo "   Host: $DB_HOST"
  echo "   Port: $DB_PORT"
  echo "   Database: $DB_NAME"
  echo "   User: $DB_USER"
  echo ""
  echo "📋 To connect directly (if you have network access):"
  echo "   PGPASSWORD='$DB_PASSWORD' psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME"
  echo ""
  echo "📋 Or use the full connection string:"
  echo "   $DATABASE_URL"
  echo ""
  echo "📋 To apply migration:"
  echo "   PGPASSWORD='$DB_PASSWORD' psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME < backend/scripts/apply-location-transfers-sql.txt"
else
  echo "⚠️  jq not installed. Showing raw secret (be careful with credentials):"
  echo "$SECRET_VALUE" | jq .
  echo ""
  echo "Install jq: sudo apt-get install jq (or brew install jq)"
fi

