-- Add location and metadata fields to audit_logs for richer audit context

-- Add nullable location_id column (linked to locations table)
ALTER TABLE "audit_logs" ADD COLUMN IF NOT EXISTS "location_id" TEXT;

-- Add nullable metadata column for flexible JSON payloads
ALTER TABLE "audit_logs" ADD COLUMN IF NOT EXISTS "metadata" JSONB;

-- Index for faster queries by location
CREATE INDEX IF NOT EXISTS "audit_logs_location_id_idx" ON "audit_logs"("location_id");

-- Foreign key to locations (set NULL on delete to preserve audit trail)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'audit_logs_location_id_fkey'
  ) THEN
    ALTER TABLE "audit_logs"
    ADD CONSTRAINT "audit_logs_location_id_fkey"
    FOREIGN KEY ("location_id") REFERENCES "locations"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;



