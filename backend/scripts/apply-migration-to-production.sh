#!/bin/bash
# Script to apply location_transfers migration to PRODUCTION RDS via ECS Exec
# This connects to the production ECS container which has access to RDS

set -e

CLUSTER_NAME="${CLUSTER_NAME:-parrot-dev-backend}"
SERVICE_NAME="${SERVICE_NAME:-parrot-dev-backend}"
REGION="${AWS_REGION:-us-east-1}"

echo "🔧 Apply Location Transfers Migration to Production RDS"
echo "======================================================="
echo "Cluster: $CLUSTER_NAME"
echo "Service: $SERVICE_NAME"
echo "Region: $REGION"
echo ""

# Get running task ARN
echo "📋 Finding running ECS task..."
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
echo "🔍 Checking if migration file exists in container..."
MIGRATION_EXISTS=$(aws ecs execute-command \
  --cluster "$CLUSTER_NAME" \
  --task "$TASK_ARN" \
  --container backend \
  --command "test -f prisma/migrations/20251126150000_add_location_transfers/migration.sql && echo 'EXISTS' || echo 'NOT_FOUND'" \
  --interactive \
  --region "$REGION" 2>&1 | grep -o "EXISTS\|NOT_FOUND" | head -1 || echo "NOT_FOUND")

if [ "$MIGRATION_EXISTS" = "EXISTS" ]; then
  echo "✅ Migration file found in container"
  echo ""
  echo "🚀 Applying migration from container file..."
  echo "   This will create location_transfers tables in PRODUCTION RDS"
  echo ""
  
  aws ecs execute-command \
    --cluster "$CLUSTER_NAME" \
    --task "$TASK_ARN" \
    --container backend \
    --command "cat prisma/migrations/20251126150000_add_location_transfers/migration.sql | psql \"\$DATABASE_URL\"" \
    --interactive \
    --region "$REGION"
else
  echo "⚠️  Migration file NOT found in container"
  echo ""
  echo "📋 Applying migration using inline SQL..."
  echo "   This will create location_transfers tables in PRODUCTION RDS"
  echo ""
  
  # Read the SQL file locally and pass it to the container
  SQL_FILE="$(dirname "$0")/../prisma/migrations/20251126150000_add_location_transfers/migration.sql"
  
  if [ ! -f "$SQL_FILE" ]; then
    echo "❌ Migration file not found at: $SQL_FILE"
    echo "   Please ensure the migration file exists locally"
    exit 1
  fi
  
  echo "📄 Reading SQL from: $SQL_FILE"
  echo ""
  
  # Use heredoc to pass SQL to psql in the container
  aws ecs execute-command \
    --cluster "$CLUSTER_NAME" \
    --task "$TASK_ARN" \
    --container backend \
    --command "psql \"\$DATABASE_URL\"" \
    --interactive \
    --region "$REGION" <<EOF
$(cat "$SQL_FILE")
EOF
fi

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
  --region "$REGION" || echo "⚠️  Could not verify (this is okay if command completed successfully)"

echo ""
echo "✅ Done! Location transfers feature should now work."
echo ""
echo "💡 Note: The connection pooling fix also needs to be deployed"
echo "   Rebuild and redeploy backend to apply connection pool settings"

