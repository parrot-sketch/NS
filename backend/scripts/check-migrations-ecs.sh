#!/bin/bash
# Script to check Prisma migration status in ECS production
# Usage: ./scripts/check-migrations-ecs.sh

set -e

CLUSTER_NAME="${CLUSTER_NAME:-parrot-dev-backend}"
SERVICE_NAME="${SERVICE_NAME:-parrot-dev-backend}"
REGION="${AWS_REGION:-us-east-1}"

echo "📊 Checking Prisma migration status in ECS..."
echo ""

# Method 1: Check CloudWatch logs (easiest)
echo "Method 1: Check CloudWatch Logs"
echo "================================"
echo "Recent migration activity:"
aws logs tail "/aws/ecs/$CLUSTER_NAME" \
  --since 2h \
  --region "$REGION" \
  --format short \
  --filter-pattern "migrate" 2>/dev/null | head -10 || echo "No recent migration logs found"

echo ""
echo ""

# Method 2: Check via ECS Exec (if enabled)
echo "Method 2: Check via ECS Exec (if enabled)"
echo "=========================================="
TASK_ARN=$(aws ecs list-tasks \
  --cluster "$CLUSTER_NAME" \
  --service-name "$SERVICE_NAME" \
  --region "$REGION" \
  --query 'taskArns[0]' \
  --output text)

if [ -n "$TASK_ARN" ] && [ "$TASK_ARN" != "None" ]; then
  echo "Task ARN: $TASK_ARN"
  echo ""
  echo "To check migration status interactively, run:"
  echo "  aws ecs execute-command \\"
  echo "    --cluster $CLUSTER_NAME \\"
  echo "    --task $TASK_ARN \\"
  echo "    --container backend \\"
  echo "    --command 'npx prisma migrate status' \\"
  echo "    --interactive \\"
  echo "    --region $REGION"
else
  echo "❌ No running tasks found"
fi

echo ""
echo ""

# Method 3: View all logs
echo "Method 3: View All Recent Logs"
echo "==============================="
echo "To view all recent backend logs:"
echo "  aws logs tail /aws/ecs/$CLUSTER_NAME --follow --region $REGION"
echo ""
echo "To search for migration-related logs:"
echo "  aws logs tail /aws/ecs/$CLUSTER_NAME --since 2h --region $REGION | grep -i migrate"





