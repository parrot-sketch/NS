#!/bin/bash
# Manual script to apply location_transfers migration directly to production database
# This bypasses Prisma's migration system and applies SQL directly

set -e

echo "🔧 Manual Location Transfers Migration Script"
echo "=============================================="
echo ""

# Check if DATABASE_URL is set
if [ -z "$DATABASE_URL" ]; then
  echo "❌ Error: DATABASE_URL environment variable is not set"
  echo "   Set it to your production database connection string"
  exit 1
fi

echo "📋 Reading migration SQL..."
MIGRATION_SQL=$(cat prisma/migrations/20251126150000_add_location_transfers/migration.sql)

echo "🔍 Checking if TransferStatus enum already exists..."
ENUM_EXISTS=$(psql "$DATABASE_URL" -tAc "SELECT 1 FROM pg_type WHERE typname = 'TransferStatus'" 2>/dev/null || echo "0")

if [ "$ENUM_EXISTS" = "1" ]; then
  echo "⚠️  TransferStatus enum already exists, skipping enum creation"
  # Remove the CREATE TYPE line from SQL
  MIGRATION_SQL=$(echo "$MIGRATION_SQL" | sed '/^-- CreateEnum$/,/^);$/d')
else
  echo "✅ TransferStatus enum does not exist, will create it"
fi

echo "🔍 Checking if location_transfers table already exists..."
TABLE_EXISTS=$(psql "$DATABASE_URL" -tAc "SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'location_transfers'" 2>/dev/null || echo "0")

if [ "$TABLE_EXISTS" = "1" ]; then
  echo "⚠️  location_transfers table already exists!"
  echo "   Migration may have already been applied"
  read -p "   Do you want to continue anyway? (y/N): " -n 1 -r
  echo
  if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "❌ Aborted"
    exit 1
  fi
else
  echo "✅ location_transfers table does not exist, will create it"
fi

echo ""
echo "🚀 Applying migration SQL..."
echo "   This will create:"
echo "   - TransferStatus enum"
echo "   - location_transfers table"
echo "   - location_transfer_items table"
echo "   - location_transfer_item_lots table"
echo "   - All indexes and foreign keys"
echo ""

# Apply the migration
if echo "$MIGRATION_SQL" | psql "$DATABASE_URL"; then
  echo ""
  echo "✅ Migration applied successfully!"
  echo ""
  echo "🔍 Verifying tables were created..."
  
  TABLES=$(psql "$DATABASE_URL" -tAc "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public' AND table_name IN ('location_transfers', 'location_transfer_items', 'location_transfer_item_lots')")
  
  if [ "$TABLES" = "3" ]; then
    echo "✅ All 3 tables exist:"
    echo "   - location_transfers"
    echo "   - location_transfer_items"
    echo "   - location_transfer_item_lots"
  else
    echo "⚠️  Expected 3 tables, found $TABLES"
  fi
  
  echo ""
  echo "✅ Migration complete! The location transfers feature should now work."
else
  echo ""
  echo "❌ Migration failed!"
  echo "   Check the error message above"
  exit 1
fi

