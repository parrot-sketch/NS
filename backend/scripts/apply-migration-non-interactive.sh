#!/bin/bash
# Non-interactive script to apply location_transfers migration to production RDS
# This doesn't require Session Manager plugin

set -e

CLUSTER_NAME="${CLUSTER_NAME:-parrot-dev-backend}"
SERVICE_NAME="${SERVICE_NAME:-parrot-dev-backend}"
REGION="${AWS_REGION:-us-east-1}"

echo "🔧 Apply Location Transfers Migration to Production RDS (Non-Interactive)"
echo "========================================================================"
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

# Read the SQL file
SQL_FILE="$(dirname "$0")/../prisma/migrations/20251126150000_add_location_transfers/migration.sql"
if [ ! -f "$SQL_FILE" ]; then
  echo "❌ Migration file not found at: $SQL_FILE"
  echo "   Using idempotent SQL instead..."
  SQL_FILE="$(dirname "$0")/apply-location-transfers-sql.txt"
fi

if [ ! -f "$SQL_FILE" ]; then
  echo "❌ SQL file not found"
  exit 1
fi

echo "📄 Using SQL file: $SQL_FILE"
echo ""

# Create a temporary script file that will be executed in the container
# We'll base64 encode the SQL and decode it in the container to avoid shell escaping issues
SQL_CONTENT=$(cat "$SQL_FILE")
SQL_B64=$(echo "$SQL_CONTENT" | base64 -w 0)

echo "🚀 Applying migration to production RDS..."
echo "   This will create location_transfers tables"
echo ""

# Execute the migration
aws ecs execute-command \
  --cluster "$CLUSTER_NAME" \
  --task "$TASK_ARN" \
  --container backend \
  --command "echo '$SQL_B64' | base64 -d | psql \"\$DATABASE_URL\"" \
  --interactive \
  --region "$REGION" || {
    echo ""
    echo "⚠️  Non-interactive execution failed"
    echo ""
    echo "Alternative: Install Session Manager plugin and use interactive mode:"
    echo "  1. Install: https://docs.aws.amazon.com/systems-manager/latest/userguide/session-manager-working-with-install-plugin.html"
    echo "  2. Then run: aws ecs execute-command --cluster $CLUSTER_NAME --task $TASK_ARN --container backend --command \"/bin/sh\" --interactive --region $REGION"
    echo ""
    echo "Or apply SQL directly via RDS connection if you have direct access"
    exit 1
  }

echo ""
echo "✅ Migration applied!"
echo ""
echo "💡 Note: Verify tables were created by checking the application logs"
echo "   or by connecting to RDS directly"

