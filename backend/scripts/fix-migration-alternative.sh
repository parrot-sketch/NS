#!/bin/bash
# Alternative fix: Force new task deployment and apply migration
# This ensures execute command works on the new task

set -e

CLUSTER_NAME="parrot-dev-backend"
SERVICE_NAME="parrot-dev-backend"
REGION="us-east-1"

echo "🔧 Fixing Production Migrations (Alternative Method)"
echo "===================================================="
echo ""

echo "📋 Step 1: Forcing new task deployment..."
echo "   This will restart the service with execute command enabled"
echo ""

# Force new deployment
aws ecs update-service \
  --cluster "$CLUSTER_NAME" \
  --service "$SERVICE_NAME" \
  --force-new-deployment \
  --region "$REGION" > /dev/null

echo "✅ New deployment triggered"
echo ""

echo "⏳ Waiting for new task to be running..."
echo "   (This may take 1-2 minutes)"
echo ""

# Wait for new task to be running
MAX_WAIT=120
ELAPSED=0
while [ $ELAPSED -lt $MAX_WAIT ]; do
  RUNNING_COUNT=$(aws ecs describe-services \
    --cluster "$CLUSTER_NAME" \
    --services "$SERVICE_NAME" \
    --region "$REGION" \
    --query 'services[0].runningCount' \
    --output text)
  
  if [ "$RUNNING_COUNT" = "1" ]; then
    # Get the new task ARN
    NEW_TASK_ARN=$(aws ecs list-tasks \
      --cluster "$CLUSTER_NAME" \
      --service-name "$SERVICE_NAME" \
      --region "$REGION" \
      --query 'taskArns[0]' \
      --output text)
    
    # Check if task is running
    TASK_STATUS=$(aws ecs describe-tasks \
      --cluster "$CLUSTER_NAME" \
      --tasks "$NEW_TASK_ARN" \
      --region "$REGION" \
      --query 'tasks[0].lastStatus' \
      --output text)
    
    if [ "$TASK_STATUS" = "RUNNING" ]; then
      echo "✅ New task is running: $NEW_TASK_ARN"
      break
    fi
  fi
  
  sleep 5
  ELAPSED=$((ELAPSED + 5))
  echo "   Waiting... ($ELAPSED seconds)"
done

if [ $ELAPSED -ge $MAX_WAIT ]; then
  echo "❌ Timeout waiting for new task"
  exit 1
fi

echo ""
echo "📋 Step 2: Waiting for task to be ready for execute command..."
echo "   (Additional 30 seconds for SSM agent to initialize)"
sleep 30

echo ""
echo "📋 Step 3: Resolving failed migration..."
echo ""

aws ecs execute-command \
  --cluster "$CLUSTER_NAME" \
  --task "$NEW_TASK_ARN" \
  --container backend \
  --command "npx prisma migrate resolve --rolled-back 20251115220000_add_cogs_to_dispatch_item" \
  --interactive \
  --region "$REGION"

echo ""
echo "📋 Step 4: Applying pending migrations..."
echo ""

aws ecs execute-command \
  --cluster "$CLUSTER_NAME" \
  --task "$NEW_TASK_ARN" \
  --container backend \
  --command "npx prisma migrate deploy" \
  --interactive \
  --region "$REGION"

echo ""
echo "✅ Migration fix complete!"

