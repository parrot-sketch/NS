#!/bin/bash
# Script to manually apply location_transfers migration via ECS Exec
# This applies the SQL directly to the database, bypassing Prisma migration system

set -e

CLUSTER_NAME="${CLUSTER_NAME:-parrot-dev-backend}"
SERVICE_NAME="${SERVICE_NAME:-parrot-dev-backend}"
REGION="${AWS_REGION:-us-east-1}"

echo "🔧 Manual Location Transfers Migration via ECS"
echo "=============================================="
echo "Cluster: $CLUSTER_NAME"
echo "Service: $SERVICE_NAME"
echo "Region: $REGION"
echo ""

# Get running task ARN
TASK_ARN=$(aws ecs list-tasks \
  --cluster "$CLUSTER_NAME" \
  --service-name "$SERVICE_NAME" \
  --region "$REGION" \
  --query 'taskArns[0]' \
  --output text)

if [ -z "$TASK_ARN" ] || [ "$TASK_ARN" == "None" ]; then
  echo "❌ No running tasks found for service $SERVICE_NAME"
  exit 1
fi

echo "✅ Found task: $TASK_ARN"
echo ""

# Check if migration file exists in container
echo "📋 Checking if migration file exists in container..."
echo "   Running: ls -la prisma/migrations/20251126150000_add_location_transfers/"

# First, check if the migration file exists
aws ecs execute-command \
  --cluster "$CLUSTER_NAME" \
  --task "$TASK_ARN" \
  --container backend \
  --command "test -f prisma/migrations/20251126150000_add_location_transfers/migration.sql && echo 'Migration file exists' || echo 'Migration file NOT found'" \
  --interactive \
  --region "$REGION" || {
    echo "⚠️  Could not check migration file. Proceeding with direct SQL application..."
  }

echo ""
echo "🚀 Applying migration SQL directly to database..."
echo "   This will create the location_transfers tables"
echo ""

# Apply migration SQL directly
# We'll use psql to execute the SQL file
aws ecs execute-command \
  --cluster "$CLUSTER_NAME" \
  --task "$TASK_ARN" \
  --container backend \
  --command "psql \"\$DATABASE_URL\" -f prisma/migrations/20251126150000_add_location_transfers/migration.sql" \
  --interactive \
  --region "$REGION" || {
    echo ""
    echo "⚠️  Direct SQL execution failed or migration file not found"
    echo ""
    echo "Alternative: Apply SQL manually via psql"
    echo "1. Connect to ECS task:"
    echo "   aws ecs execute-command --cluster $CLUSTER_NAME --task $TASK_ARN --container backend --interactive --region $REGION"
    echo ""
    echo "2. Then run:"
    echo "   psql \"\$DATABASE_URL\" -f prisma/migrations/20251126150000_add_location_transfers/migration.sql"
    echo ""
    echo "Or copy the SQL and run it directly:"
    echo "   cat prisma/migrations/20251126150000_add_location_transfers/migration.sql | psql \"\$DATABASE_URL\""
    exit 1
  }

echo ""
echo "✅ Migration applied!"
echo ""
echo "🔍 Verifying tables were created..."
aws ecs execute-command \
  --cluster "$CLUSTER_NAME" \
  --task "$TASK_ARN" \
  --container backend \
  --command "psql \"\$DATABASE_URL\" -tAc \"SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public' AND table_name IN ('location_transfers', 'location_transfer_items', 'location_transfer_item_lots')\"" \
  --interactive \
  --region "$REGION" || echo "⚠️  Could not verify tables"

echo ""
echo "✅ Done! The location transfers feature should now work."

