#!/bin/bash
# Script to seed the production database in ECS
# Usage: ./scripts/seed-ecs.sh

set -e

CLUSTER_NAME="${CLUSTER_NAME:-parrot-dev-backend}"
SERVICE_NAME="${SERVICE_NAME:-parrot-dev-backend}"
REGION="${AWS_REGION:-us-east-1}"

echo "🌱 Seeding production database in ECS..."
echo ""

# Method 1: Force new deployment with SEED_DB=true (Recommended)
echo "Method 1: Force new deployment (SEED_DB=true already set in Terraform)"
echo "========================================================================"
echo "This will trigger a new deployment and seeding will run automatically."
echo ""

read -p "Force new deployment now? (y/N): " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
  echo "🚀 Forcing new deployment..."
  aws ecs update-service \
    --cluster "$CLUSTER_NAME" \
    --service "$SERVICE_NAME" \
    --force-new-deployment \
    --region "$REGION" \
    --query 'service.{Status:status,TaskDefinition:taskDefinition}' \
    --output table
  
  echo ""
  echo "✅ Deployment initiated! Seeding will run automatically."
  echo ""
  echo "Monitor seeding progress:"
  echo "  aws logs tail /aws/ecs/$CLUSTER_NAME --follow --region $REGION | grep -i seed"
  echo ""
  echo "Or view all logs:"
  echo "  aws logs tail /aws/ecs/$CLUSTER_NAME --follow --region $REGION"
else
  echo "Skipped. You can run this later or use Method 2."
fi

echo ""
echo ""

# Method 2: Run seed manually via ECS Exec (if enabled)
echo "Method 2: Run seed manually via ECS Exec"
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
  echo "To run seed manually (if ECS Exec is enabled):"
  echo "  aws ecs execute-command \\"
  echo "    --cluster $CLUSTER_NAME \\"
  echo "    --task $TASK_ARN \\"
  echo "    --container backend \\"
  echo "    --command 'npm run prisma:seed' \\"
  echo "    --interactive \\"
  echo "    --region $REGION"
else
  echo "❌ No running tasks found"
fi

echo ""
echo ""

# Test credentials summary
echo "📋 Test Credentials (after seeding):"
echo "===================================="
echo ""
echo "👤 Admin User:"
echo "   Email: admin@medical.com"
echo "   Password: TestPassword123!"
echo ""
echo "👤 Manager User:"
echo "   Email: manager@medical.com"
echo "   Password: TestPassword123!"
echo ""
echo "👤 Staff User:"
echo "   Email: staff@medical.com"
echo "   Password: TestPassword123!"
echo ""
echo "👤 Viewer User:"
echo "   Email: viewer@medical.com"
echo "   Password: TestPassword123!"
echo ""





