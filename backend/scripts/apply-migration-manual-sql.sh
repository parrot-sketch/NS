#!/bin/bash
# Apply location_transfers migration manually using the idempotent SQL
# This bypasses Prisma's migration tracking and applies the SQL directly

set -e

CLUSTER_NAME="${CLUSTER_NAME:-parrot-dev-backend}"
SERVICE_NAME="${SERVICE_NAME:-parrot-dev-backend}"
REGION="${AWS_REGION:-us-east-1}"

echo "🔧 Apply Location Transfers Migration (Manual SQL)"
echo "=================================================="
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
echo "   Marking '20251115220000_add_cogs_to_dispatch_item' as rolled back"
echo ""

# Mark failed migration as rolled back
aws ecs execute-command \
  --cluster "$CLUSTER_NAME" \
  --task "$TASK_ARN" \
  --container backend \
  --command "npx prisma migrate resolve --rolled-back 20251115220000_add_cogs_to_dispatch_item" \
  --interactive \
  --region "$REGION" 2>&1 || echo "⚠️  Note: Migration may already be resolved"

echo ""
echo "📋 Step 2: Applying location_transfers migration SQL directly..."
echo "   Using idempotent SQL from apply-location-transfers-sql.txt"
echo ""

# Apply the idempotent SQL directly
aws ecs execute-command \
  --cluster "$CLUSTER_NAME" \
  --task "$TASK_ARN" \
  --container backend \
  --command "cat scripts/apply-location-transfers-sql.txt | psql \"\$DATABASE_URL\"" \
  --interactive \
  --region "$REGION" || {
    echo "⚠️  Could not apply SQL (Session Manager plugin may not be installed)"
    echo ""
    echo "Alternative: Apply via Prisma migrate deploy after resolving the failed migration:"
    echo "   aws ecs execute-command --cluster $CLUSTER_NAME --task $TASK_ARN --container backend --command \"npx prisma migrate deploy\" --interactive --region $REGION"
    exit 1
  }

echo ""
echo "📋 Step 3: Marking migration as applied in Prisma..."
echo ""

# Mark the migration as applied in Prisma's tracking table
aws ecs execute-command \
  --cluster "$CLUSTER_NAME" \
  --task "$TASK_ARN" \
  --container backend \
  --command "npx prisma migrate resolve --applied 20251126150000_add_location_transfers" \
  --interactive \
  --region "$REGION" 2>&1 || echo "⚠️  Note: Migration may already be marked as applied"

echo ""
echo "✅ Migration applied manually!"
echo ""
echo "📊 Verifying tables exist..."
aws ecs execute-command \
  --cluster "$CLUSTER_NAME" \
  --task "$TASK_ARN" \
  --container backend \
  --command "psql \"\$DATABASE_URL\" -c \"SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_name LIKE 'location_transfer%' ORDER BY table_name;\"" \
  --interactive \
  --region "$REGION" 2>&1 || echo "⚠️  Could not verify (Session Manager plugin may not be installed)"

