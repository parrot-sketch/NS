#!/bin/bash
# Fix failed migrations in production and apply location_transfers migration

set -e

CLUSTER_NAME="${CLUSTER_NAME:-parrot-dev-backend}"
SERVICE_NAME="${SERVICE_NAME:-parrot-dev-backend}"
REGION="${AWS_REGION:-us-east-1}"

echo "🔧 Fixing Production Migrations"
echo "==============================="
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

echo "📋 Step 1: Resolving failed migration..."
echo "   The migration '20251115220000_add_cogs_to_dispatch_item' failed"
echo "   We'll mark it as rolled back since the columns already exist"
echo ""

# Mark the failed migration as rolled back
aws ecs execute-command \
  --cluster "$CLUSTER_NAME" \
  --task "$TASK_ARN" \
  --container backend \
  --command "npx prisma migrate resolve --rolled-back 20251115220000_add_cogs_to_dispatch_item" \
  --interactive \
  --region "$REGION" || {
    echo "⚠️  Could not resolve migration (Session Manager plugin may not be installed)"
    echo "   You can run this manually:"
    echo "   aws ecs execute-command --cluster $CLUSTER_NAME --task $TASK_ARN --container backend --command \"npx prisma migrate resolve --rolled-back 20251115220000_add_cogs_to_dispatch_item\" --interactive --region $REGION"
    exit 1
  }

echo ""
echo "📋 Step 2: Applying location_transfers migration..."
echo ""

# Apply the location_transfers migration
aws ecs execute-command \
  --cluster "$CLUSTER_NAME" \
  --task "$TASK_ARN" \
  --container backend \
  --command "npx prisma migrate deploy" \
  --interactive \
  --region "$REGION" || {
    echo "⚠️  Could not apply migration (Session Manager plugin may not be installed)"
    echo "   You can run this manually:"
    echo "   aws ecs execute-command --cluster $CLUSTER_NAME --task $TASK_ARN --container backend --command \"npx prisma migrate deploy\" --interactive --region $REGION"
    exit 1
  }

echo ""
echo "✅ Migrations fixed!"
echo ""
echo "📊 Verifying migration status..."
aws ecs execute-command \
  --cluster "$CLUSTER_NAME" \
  --task "$TASK_ARN" \
  --container backend \
  --command "npx prisma migrate status" \
  --interactive \
  --region "$REGION" || echo "⚠️  Could not verify (Session Manager plugin may not be installed)"

