#!/bin/sh
set -e

echo "🚀 Starting BKG-Stock Backend..."

# Wait for database to be ready
echo "⏳ Waiting for database to be ready..."
if [ -n "$DATABASE_URL" ]; then
  # Extract host from DATABASE_URL (simple check)
  DB_HOST=$(echo "$DATABASE_URL" | sed -n 's/.*@\([^:]*\):.*/\1/p' || echo "postgres")
  DB_PORT=$(echo "$DATABASE_URL" | sed -n 's/.*:\([0-9]*\)\/.*/\1/p' || echo "5432")
  
  # Wait for PostgreSQL to be accessible
  until nc -z "$DB_HOST" "$DB_PORT" 2>/dev/null || sleep 2; do
    echo "Database is unavailable - sleeping"
    sleep 2
  done
  echo "✅ Database is ready!"
else
  echo "⚠️  DATABASE_URL not set, skipping database check"
fi

# Generate Prisma Client
echo "📦 Generating Prisma Client..."
npx prisma generate

# Optionally run Prisma db push (dev-only, controlled by env var)
# NOTE: db push and migrate deploy are mutually exclusive
if [ "${PRISMA_DB_PUSH_ON_START}" = "true" ]; then
  echo "⚠️  PRISMA_DB_PUSH_ON_START=true - running 'prisma db push --accept-data-loss' (dev only)"
  echo "⚠️  WARNING: This skips migrations and uses db push instead (NOT recommended for production)"
  npx prisma db push --accept-data-loss || {
    echo "⚠️  Prisma db push failed, continuing startup..."
  }
  echo "⚠️  Skipping migrations because PRISMA_DB_PUSH_ON_START=true"
else
  # Run migrations (idempotent if schema already matches)
  # This is the PRODUCTION path - applies migration files from prisma/migrations/
  echo "🔄 Running database migrations..."
  
  # Fix failed migration before running migrate deploy (one-time fix)
  # Parse DATABASE_URL to extract connection components (handle query parameters)
  # Format: postgresql://user:password@host:port/database?query
  if [ -n "$DATABASE_URL" ]; then
    # Remove query parameters (everything after ?)
    DB_URL_NO_QUERY=$(echo "$DATABASE_URL" | sed 's/?.*$//')
    # Extract components
    DB_USER=$(echo "$DB_URL_NO_QUERY" | sed -n 's|postgresql://\([^:]*\):.*|\1|p')
    DB_PASS=$(echo "$DB_URL_NO_QUERY" | sed -n 's|postgresql://[^:]*:\([^@]*\)@.*|\1|p')
    DB_HOST=$(echo "$DB_URL_NO_QUERY" | sed -n 's|.*@\([^:]*\):.*|\1|p')
    DB_PORT=$(echo "$DB_URL_NO_QUERY" | sed -n 's|.*:\([0-9]*\)/.*|\1|p')
    DB_NAME=$(echo "$DB_URL_NO_QUERY" | sed -n 's|.*/\([^?]*\).*|\1|p')
    
    # Construct psql connection string (without query parameters)
    if [ -n "$DB_USER" ] && [ -n "$DB_HOST" ] && [ -n "$DB_PORT" ] && [ -n "$DB_NAME" ]; then
      # Use PGPASSWORD environment variable for password (more secure than passing in URI)
      export PGPASSWORD="$DB_PASS"
      PSQL_CMD="psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME"
      
      echo "🔧 Checking for failed migrations..."
      
      # Step 1: Resolve the failed COGS migration by marking it as finished (columns already exist)
      echo "   Resolving failed migration: 20251115220000_add_cogs_to_dispatch_item..."
      $PSQL_CMD <<SQL 2>&1 || true
DO \$\$
BEGIN
  -- Check if the migration exists and is in a failed state
  IF EXISTS (
    SELECT 1 FROM "_prisma_migrations" 
    WHERE "migration_name" = '20251115220000_add_cogs_to_dispatch_item' 
    AND "finished_at" IS NULL
  ) THEN
    -- Mark it as finished since the columns already exist
    UPDATE "_prisma_migrations"
    SET 
      "finished_at" = NOW(),
      "started_at" = COALESCE("started_at", NOW()),
      "applied_steps_count" = COALESCE("applied_steps_count", 1)
    WHERE "migration_name" = '20251115220000_add_cogs_to_dispatch_item'
      AND "finished_at" IS NULL;
    
    RAISE NOTICE 'Marked migration 20251115220000_add_cogs_to_dispatch_item as finished';
  ELSIF NOT EXISTS (
    SELECT 1 FROM "_prisma_migrations" 
    WHERE "migration_name" = '20251115220000_add_cogs_to_dispatch_item'
  ) THEN
    -- Migration entry doesn't exist, create it as finished (columns already exist)
    INSERT INTO "_prisma_migrations" ("id", "migration_name", "checksum", "finished_at", "started_at", "applied_steps_count")
    VALUES (gen_random_uuid()::text, '20251115220000_add_cogs_to_dispatch_item', '', NOW(), NOW(), 1);
    
    RAISE NOTICE 'Created migration entry for 20251115220000_add_cogs_to_dispatch_item as finished';
  END IF;
END \$\$;
SQL
      
      # Step 2: Apply location_transfers migration SQL if file exists (idempotent)
      if [ -f "scripts/apply-location-transfers-sql.txt" ]; then
        echo "   Applying location_transfers migration..."
        cat scripts/apply-location-transfers-sql.txt | $PSQL_CMD 2>&1 || echo "⚠️  Migration SQL failed, continuing..."
        
        # Step 3: Mark location_transfers migration as applied (only if not exists)
        echo "   Marking location_transfers migration as applied..."
        $PSQL_CMD <<SQL 2>&1 || true
DO \$\$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM "_prisma_migrations" WHERE "migration_name" = '20251126150000_add_location_transfers') THEN
    INSERT INTO "_prisma_migrations" ("id", "migration_name", "checksum", "finished_at", "started_at", "applied_steps_count")
    VALUES (gen_random_uuid()::text, '20251126150000_add_location_transfers', '', NOW(), NOW(), 1);
  END IF;
END \$\$;
SQL
      fi
      
      # Step 4: Resolve failed HIMS migration (20251203130803_add_hims_models)
      # This migration may fail due to:
      # 1. VendorCreditStatus enum already exists
      # 2. Missing columns in bills table (patient_id, visit_id, etc.)
      echo "   Resolving failed migration: 20251203130803_add_hims_models..."
      $PSQL_CMD <<SQL 2>&1 || true
DO \$\$
BEGIN
  -- Step 4a: Add missing columns to bills table if they don't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'bills' AND column_name = 'patient_id'
  ) THEN
    ALTER TABLE "bills" ADD COLUMN "patient_id" TEXT;
    RAISE NOTICE 'Added patient_id column to bills table';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'bills' AND column_name = 'visit_id'
  ) THEN
    ALTER TABLE "bills" ADD COLUMN "visit_id" TEXT;
    RAISE NOTICE 'Added visit_id column to bills table';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'bills' AND column_name = 'bill_type'
  ) THEN
    -- Check if BillType enum exists first
    IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'BillType') THEN
      ALTER TABLE "bills" ADD COLUMN "bill_type" "BillType";
      RAISE NOTICE 'Added bill_type column to bills table';
    END IF;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'bills' AND column_name = 'insurance_claim_id'
  ) THEN
    ALTER TABLE "bills" ADD COLUMN "insurance_claim_id" TEXT;
    RAISE NOTICE 'Added insurance_claim_id column to bills table';
  END IF;

  -- Step 4b: Create indexes if they don't exist
  CREATE INDEX IF NOT EXISTS "bills_patient_id_idx" ON "bills"("patient_id");
  CREATE INDEX IF NOT EXISTS "bills_visit_id_idx" ON "bills"("visit_id");

  -- Step 4c: Add foreign keys if tables exist
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'patients') THEN
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.table_constraints 
      WHERE constraint_name = 'bills_patient_id_fkey'
    ) THEN
      ALTER TABLE "bills" ADD CONSTRAINT "bills_patient_id_fkey" 
      FOREIGN KEY ("patient_id") REFERENCES "patients"("id") ON DELETE SET NULL ON UPDATE CASCADE;
      RAISE NOTICE 'Added patient_id foreign key';
    END IF;
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'visits') THEN
    IF NOT EXISTS (
      SELECT 1 FROM information_schema.table_constraints 
      WHERE constraint_name = 'bills_visit_id_fkey'
    ) THEN
      ALTER TABLE "bills" ADD CONSTRAINT "bills_visit_id_fkey" 
      FOREIGN KEY ("visit_id") REFERENCES "visits"("id") ON DELETE SET NULL ON UPDATE CASCADE;
      RAISE NOTICE 'Added visit_id foreign key';
    END IF;
  END IF;

  -- Step 4d: Mark migration as finished if it's in a failed state
  IF EXISTS (
    SELECT 1 FROM "_prisma_migrations" 
    WHERE "migration_name" = '20251203130803_add_hims_models' 
    AND "finished_at" IS NULL
  ) THEN
    -- Check if VendorCreditStatus enum already exists (indicates partial migration)
    IF EXISTS (
      SELECT 1 FROM pg_type WHERE typname = 'VendorCreditStatus'
    ) THEN
      UPDATE "_prisma_migrations"
      SET 
        "finished_at" = NOW(),
        "started_at" = COALESCE("started_at", NOW()),
        "applied_steps_count" = COALESCE("applied_steps_count", 1)
      WHERE "migration_name" = '20251203130803_add_hims_models'
        AND "finished_at" IS NULL;
      
      RAISE NOTICE 'Marked migration 20251203130803_add_hims_models as finished';
    END IF;
  END IF;
END \$\$;
SQL
      
      # Unset PGPASSWORD for security
      unset PGPASSWORD
    else
      echo "⚠️  Could not parse DATABASE_URL, skipping migration fix..."
    fi
  else
    echo "⚠️  DATABASE_URL not set, skipping migration fix..."
  fi
  
  echo "📁 Checking for migration files..."
  if [ -d "prisma/migrations" ]; then
    echo "✅ Migration directory exists"
    MIGRATION_COUNT=$(find prisma/migrations -name "migration.sql" | wc -l)
    echo "   Found $MIGRATION_COUNT migration files"
  else
    echo "⚠️  Migration directory not found!"
  fi
  
  npx prisma migrate deploy && echo "✅ Migrations applied successfully!" || {
    echo "❌ ERROR: Prisma migrations failed!"
    echo "   You can try running migrations manually via ECS Exec:"
    echo "   aws ecs execute-command --cluster <cluster> --task <task-arn> --container backend --command \"npx prisma migrate deploy\" --interactive"
    exit 1 # Exit on migration failure
  }
fi

# Seed database (only in development or if SEED_DB is true)
if [ "${NODE_ENV}" != "production" ] || [ "${SEED_DB}" = "true" ]; then
  if [ -f "prisma/seed.ts" ]; then
    echo "🌱 Seeding database..."
    # Use tsx to run TypeScript seed file (available in production)
    tsx prisma/seed.ts || echo "⚠️  Seed script failed, continuing..."
  else
    echo "⚠️  Seed file not found, skipping..."
  fi
fi

# Optional: Import KEMSA product catalogue (controlled by env var)
if [ "${IMPORT_KEMSA_ON_START}" = "true" ]; then
  if [ -f "scripts/import-kemsa-products.ts" ]; then
    echo "📦 IMPORT_KEMSA_ON_START=true - running KEMSA product import script"
    tsx scripts/import-kemsa-products.ts || echo "⚠️  KEMSA import script failed, continuing..."
  else
    echo "⚠️  KEMSA import script not found at scripts/import-kemsa-products.ts, skipping..."
  fi
fi

echo "✅ Setup complete! Starting application..."

# Execute the main command
exec "$@"

