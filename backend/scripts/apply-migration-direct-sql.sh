#!/bin/bash
# Apply migration SQL directly via container (bypasses Prisma migration tracking)
# This is a fallback if execute command works but Prisma migrate deploy fails

set -e

CLUSTER_NAME="parrot-dev-backend"
SERVICE_NAME="parrot-dev-backend"
REGION="us-east-1"

echo "🔧 Apply Migration SQL Directly via Container"
echo "============================================="
echo ""

# Get task ARN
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

echo "✅ Task: $TASK_ARN"
echo ""

echo "📋 Applying migration SQL directly..."
echo "   (This bypasses Prisma's migration tracking)"
echo ""

# Apply SQL directly
aws ecs execute-command \
  --cluster "$CLUSTER_NAME" \
  --task "$TASK_ARN" \
  --container backend \
  --command "cat scripts/apply-location-transfers-sql.txt | psql \"\$DATABASE_URL\"" \
  --interactive \
  --region "$REGION"

echo ""
echo "✅ SQL applied!"
echo ""
echo "📋 Verifying tables..."
aws ecs execute-command \
  --cluster "$CLUSTER_NAME" \
  --task "$TASK_ARN" \
  --container backend \
  --command "psql \"\$DATABASE_URL\" -c \"SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_name LIKE 'location_transfer%' ORDER BY table_name;\"" \
  --interactive \
  --region "$REGION"

echo ""
echo "⚠️  IMPORTANT: Mark migration as applied in Prisma"
echo "   Run this when execute command is working:"
echo "   npx prisma migrate resolve --applied 20251126150000_add_location_transfers"

