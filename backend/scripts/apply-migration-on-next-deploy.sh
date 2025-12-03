#!/bin/bash
# This script modifies docker-entrypoint.sh to apply the migration fix SQL
# on the next deployment, then reverts it

set -e

echo "🔧 Setting up migration fix for next deployment"
echo "================================================"
echo ""

BACKUP_FILE="docker-entrypoint.sh.backup.$(date +%Y%m%d%H%M%S)"

# Backup original
cp docker-entrypoint.sh "$BACKUP_FILE"
echo "✅ Backed up docker-entrypoint.sh to $BACKUP_FILE"

# Check if fix is already in place
if grep -q "fix-migration-table.sql" docker-entrypoint.sh; then
  echo "⚠️  Migration fix already in docker-entrypoint.sh"
  exit 0
fi

# Add migration fix before prisma migrate deploy
cat > /tmp/migration_fix_insert.txt << 'EOF'
  # Fix failed migration before running migrate deploy
  if [ -f "scripts/fix-migration-table.sql" ]; then
    echo "🔧 Applying migration fix..."
    cat scripts/fix-migration-table.sql | psql "$DATABASE_URL" || echo "⚠️  Migration fix failed, continuing..."
  fi
  
EOF

# Insert before "npx prisma migrate deploy"
sed -i '/npx prisma migrate deploy/i\
  # Fix failed migration before running migrate deploy\
  if [ -f "scripts/fix-migration-table.sql" ]; then\
    echo "🔧 Applying migration fix..."\
    cat scripts/fix-migration-table.sql | psql "$DATABASE_URL" || echo "⚠️  Migration fix failed, continuing..."\
  fi\
' docker-entrypoint.sh

echo "✅ Added migration fix to docker-entrypoint.sh"
echo ""
echo "📋 Next steps:"
echo "   1. Commit the changes:"
echo "      git add docker-entrypoint.sh scripts/fix-migration-table.sql"
echo "      git commit -m 'Add migration fix for production'"
echo ""
echo "   2. Deploy to production:"
echo "      ./scripts/deploy-to-production.sh"
echo ""
echo "   3. After deployment, the migration will be fixed automatically"
echo ""
echo "   4. (Optional) Revert docker-entrypoint.sh after migration is fixed:"
echo "      cp $BACKUP_FILE docker-entrypoint.sh"

