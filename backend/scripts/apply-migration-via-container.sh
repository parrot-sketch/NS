#!/bin/bash
# Apply migration via ECS container (which has RDS network access)
# This uses the container's psql to connect to RDS

set -e

CLUSTER_NAME="parrot-dev-backend"
SERVICE_NAME="parrot-dev-backend"
REGION="us-east-1"

echo "🔧 Apply Location Transfers Migration via ECS Container"
echo "======================================================"
echo ""

# Get task ARN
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

echo "⏳ Waiting 90 seconds for SSM agent to initialize..."
echo "   (This is necessary for execute command to work)"
echo ""
for i in {1..18}; do
  echo -ne "   Waiting... $((i*5)) seconds\r"
  sleep 5
done
echo ""

echo ""
echo "📋 Step 1: Resolving failed migration..."
echo "   Marking '20251115220000_add_cogs_to_dispatch_item' as rolled back"
echo ""

aws ecs execute-command \
  --cluster "$CLUSTER_NAME" \
  --task "$TASK_ARN" \
  --container backend \
  --command "npx prisma migrate resolve --rolled-back 20251115220000_add_cogs_to_dispatch_item" \
  --interactive \
  --region "$REGION" || {
    echo "⚠️  Execute command still not ready. Trying alternative method..."
    echo ""
    echo "📋 Alternative: Applying SQL directly via container's psql..."
    echo ""
    
    # Apply SQL via container's psql
    aws ecs execute-command \
      --cluster "$CLUSTER_NAME" \
      --task "$TASK_ARN" \
      --container backend \
      --command "cat scripts/apply-location-transfers-sql.txt | psql \"\$DATABASE_URL\"" \
      --interactive \
      --region "$REGION" || {
        echo "❌ Could not apply migration"
        echo ""
        echo "💡 Try waiting a few more minutes and running this script again"
        echo "   Or check ECS service logs for migration status"
        exit 1
      }
    
    echo ""
    echo "✅ Migration SQL applied!"
    echo ""
    echo "📋 Marking migration as applied in Prisma..."
    aws ecs execute-command \
      --cluster "$CLUSTER_NAME" \
      --task "$TASK_ARN" \
      --container backend \
      --command "npx prisma migrate resolve --applied 20251126150000_add_location_transfers" \
      --interactive \
      --region "$REGION" || echo "⚠️  Could not mark as applied (may need to retry)"
    
    exit 0
  }

echo ""
echo "📋 Step 2: Applying pending migrations..."
echo ""

aws ecs execute-command \
  --cluster "$CLUSTER_NAME" \
  --task "$TASK_ARN" \
  --container backend \
  --command "npx prisma migrate deploy" \
  --interactive \
  --region "$REGION"

echo ""
echo "✅ Migration fix complete!"
echo ""
echo "📊 Verifying migration status..."
aws ecs execute-command \
  --cluster "$CLUSTER_NAME" \
  --task "$TASK_ARN" \
  --container backend \
  --command "npx prisma migrate status" \
  --interactive \
  --region "$REGION"

