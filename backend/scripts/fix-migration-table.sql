-- Fix migration tracking in _prisma_migrations table
-- This resolves the failed migration and applies location_transfers migration
-- Run this via the container's psql when execute command works, or on next deployment

-- Step 1: Mark the failed migration as rolled back
UPDATE "_prisma_migrations"
SET "finished_at" = NOW(),
    "rolled_back_at" = NOW()
WHERE "migration_name" = '20251115220000_add_cogs_to_dispatch_item'
  AND "finished_at" IS NULL;

-- Step 2: Apply location_transfers migration if tables don't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name = 'location_transfers'
  ) THEN
    -- Tables don't exist, apply the migration SQL
    RAISE NOTICE 'Applying location_transfers migration...';
    -- The actual SQL will be applied via the apply-location-transfers-sql.txt file
    -- This is just a marker
  END IF;
END $$;

-- Step 3: Apply the migration SQL (idempotent)
\i scripts/apply-location-transfers-sql.txt

-- Step 4: Mark location_transfers migration as applied
INSERT INTO "_prisma_migrations" (
  "id",
  "migration_name",
  "checksum",
  "finished_at",
  "started_at",
  "applied_steps_count"
) VALUES (
  gen_random_uuid()::text,
  '20251126150000_add_location_transfers',
  '', -- Checksum not critical for manual entry
  NOW(),
  NOW(),
  1
) ON CONFLICT ("migration_name") DO NOTHING;

-- Verify
SELECT 
  "migration_name",
  "finished_at",
  "rolled_back_at"
FROM "_prisma_migrations"
WHERE "migration_name" IN (
  '20251115220000_add_cogs_to_dispatch_item',
  '20251126150000_add_location_transfers'
)
ORDER BY "migration_name";

