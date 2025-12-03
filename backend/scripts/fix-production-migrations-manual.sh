#!/bin/bash
# Manual fix for production migrations
# Run this script after installing Session Manager plugin

set -e

CLUSTER_NAME="parrot-dev-backend"
SERVICE_NAME="parrot-dev-backend"
REGION="us-east-1"

echo "🔧 Fixing Production Migrations"
echo "==============================="
echo ""

# Get running task ARN
echo "📋 Getting task ARN..."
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

echo "📋 Step 1: Resolving failed migration..."
echo "   Marking '20251115220000_add_cogs_to_dispatch_item' as rolled back"
echo "   (The columns already exist, so we mark it as rolled back)"
echo ""

aws ecs execute-command \
  --cluster "$CLUSTER_NAME" \
  --task "$TASK_ARN" \
  --container backend \
  --command "npx prisma migrate resolve --rolled-back 20251115220000_add_cogs_to_dispatch_item" \
  --interactive \
  --region "$REGION"

echo ""
echo "📋 Step 2: Applying pending migrations..."
echo "   This will apply the location_transfers migration"
echo ""

aws ecs execute-command \
  --cluster "$CLUSTER_NAME" \
  --task "$TASK_ARN" \
  --container backend \
  --command "npx prisma migrate deploy" \
  --interactive \
  --region "$REGION"

echo ""
echo "📋 Step 3: Verifying migration status..."
echo ""

aws ecs execute-command \
  --cluster "$CLUSTER_NAME" \
  --task "$TASK_ARN" \
  --container backend \
  --command "npx prisma migrate status" \
  --interactive \
  --region "$REGION"

echo ""
echo "✅ Migration fix complete!"
echo ""
echo "📊 To verify tables exist, run:"
echo "   aws ecs execute-command --cluster $CLUSTER_NAME --task $TASK_ARN --container backend --command \"psql \\\"\\\$DATABASE_URL\\\" -c \\\"SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_name LIKE 'location_transfer%' ORDER BY table_name;\\\"\" --interactive --region $REGION"

