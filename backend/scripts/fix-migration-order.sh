#!/bin/bash
# Fix migration order issue by removing old migration entry and applying new one

set -e

cd "$(dirname "$0")/.."

echo "🔧 Fixing Migration Order"
echo "=========================="
echo ""

# Check if we can connect to the database
echo "📋 Checking database connection..."
if ! npx prisma db execute --stdin <<< "SELECT 1;" > /dev/null 2>&1; then
  echo "❌ Cannot connect to database. Please check DATABASE_URL in .env"
  exit 1
fi

echo "✅ Database connection OK"
echo ""

# Check if old migration exists in database
echo "🔍 Checking for old migration entry..."
OLD_MIGRATION_EXISTS=$(npx prisma db execute --stdin <<< "SELECT COUNT(*) FROM _prisma_migrations WHERE migration_name = '20250101000000_add_cogs_to_dispatch_item';" 2>&1 | grep -o '[0-9]' | head -1 || echo "0")

if [ "$OLD_MIGRATION_EXISTS" != "0" ]; then
  echo "⚠️  Found old migration entry in database"
  echo "🗑️  Removing old migration entry..."
  npx prisma db execute --stdin <<< "DELETE FROM _prisma_migrations WHERE migration_name = '20250101000000_add_cogs_to_dispatch_item';" > /dev/null 2>&1 || {
    echo "❌ Failed to remove old migration entry"
    echo "   You may need to run this manually:"
    echo "   DELETE FROM _prisma_migrations WHERE migration_name = '20250101000000_add_cogs_to_dispatch_item';"
    exit 1
  }
  echo "✅ Removed old migration entry"
else
  echo "ℹ️  Old migration entry not found (may have been removed already)"
fi

echo ""

# Check if COGS columns already exist
echo "🔍 Checking if COGS columns exist..."
COLS_EXIST=$(npx prisma db execute --stdin <<< "SELECT COUNT(*) FROM information_schema.columns WHERE table_name = 'dispatch_items' AND column_name IN ('unit_cost', 'total_cost');" 2>&1 | grep -o '[0-9]' | head -1 || echo "0")

if [ "$COLS_EXIST" = "2" ]; then
  echo "✅ COGS columns already exist"
  echo "📝 Marking new migration as applied..."
  # Mark the new migration as applied without running it
  npx prisma migrate resolve --applied 20251115220000_add_cogs_to_dispatch_item 2>&1 || {
    echo "⚠️  Could not mark migration as applied automatically"
    echo "   You may need to run: npx prisma migrate resolve --applied 20251115220000_add_cogs_to_dispatch_item"
  }
else
  echo "⚠️  COGS columns do not exist"
  echo "🚀 Applying migration..."
  npx prisma migrate deploy 2>&1 || {
    echo "❌ Migration failed"
    exit 1
  }
fi

echo ""
echo "✅ Migration order fixed!"
echo ""
echo "📋 Current migration status:"
npx prisma migrate status

