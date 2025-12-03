#!/bin/bash
# Check migration status in production ECS container

set -e

CLUSTER_NAME="${CLUSTER_NAME:-parrot-dev-backend}"
SERVICE_NAME="${SERVICE_NAME:-parrot-dev-backend}"
REGION="${AWS_REGION:-us-east-1}"

echo "🔍 Checking Migration Status in Production"
echo "=========================================="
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
  echo "❌ No running tasks found"
  exit 1
fi

echo "✅ Found task: $TASK_ARN"
echo ""

echo "📋 Checking if migration file exists in container..."
aws ecs execute-command \
  --cluster "$CLUSTER_NAME" \
  --task "$TASK_ARN" \
  --container backend \
  --command "test -f prisma/migrations/20251126150000_add_location_transfers/migration.sql && echo '✅ Migration file exists' || echo '❌ Migration file NOT found'" \
  --interactive \
  --region "$REGION" 2>&1 || echo "⚠️  Could not check (Session Manager plugin may not be installed)"

echo ""
echo "📊 Checking migration status..."
aws ecs execute-command \
  --cluster "$CLUSTER_NAME" \
  --task "$TASK_ARN" \
  --container backend \
  --command "npx prisma migrate status" \
  --interactive \
  --region "$REGION" 2>&1 || echo "⚠️  Could not check (Session Manager plugin may not be installed)"

echo ""
echo "🔍 Checking if tables exist..."
aws ecs execute-command \
  --cluster "$CLUSTER_NAME" \
  --task "$TASK_ARN" \
  --container backend \
  --command "psql \"\$DATABASE_URL\" -c \"SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_name LIKE 'location_transfer%' ORDER BY table_name;\"" \
  --interactive \
  --region "$REGION" 2>&1 || echo "⚠️  Could not check (Session Manager plugin may not be installed)"

