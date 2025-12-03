#!/bin/bash
# Script to run Prisma migrations in ECS production environment
# Usage: ./scripts/run-migrations-ecs.sh

set -e

CLUSTER_NAME="${CLUSTER_NAME:-parrot-dev-backend}"
SERVICE_NAME="${SERVICE_NAME:-parrot-dev-backend}"
REGION="${AWS_REGION:-us-east-1}"

echo "🔄 Running Prisma migrations in ECS..."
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

# Check if ECS Exec is enabled (required for interactive commands)
echo "📝 Note: This requires ECS Exec to be enabled on the task"
echo "   If not enabled, migrations will run automatically on next container restart"
echo ""

# Option 1: Use ECS Exec (if enabled)
if command -v aws ecs execute-command &> /dev/null; then
  echo "🚀 Running migrations via ECS Exec..."
  aws ecs execute-command \
    --cluster "$CLUSTER_NAME" \
    --task "$TASK_ARN" \
    --container backend \
    --command "npx prisma migrate deploy" \
    --interactive \
    --region "$REGION"
else
  echo "⚠️  ECS Exec not available. Migrations will run automatically on container restart."
  echo ""
  echo "To force migrations, restart the ECS service:"
  echo "  aws ecs update-service --cluster $CLUSTER_NAME --service $SERVICE_NAME --force-new-deployment --region $REGION"
fi

echo ""
echo "✅ Migration process initiated!"
echo ""
echo "To check migration status, view CloudWatch logs:"
echo "  aws logs tail /aws/ecs/$CLUSTER_NAME --follow --region $REGION"





