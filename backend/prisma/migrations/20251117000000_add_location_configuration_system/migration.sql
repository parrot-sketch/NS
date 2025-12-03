-- CreateEnum (idempotent)
DO $$
BEGIN
    CREATE TYPE "LocationGroupType" AS ENUM ('FACILITY', 'REGION', 'DEPARTMENT', 'CUSTOM');
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

-- AlterTable: Add new fields to locations (idempotent)
ALTER TABLE "locations" ADD COLUMN IF NOT EXISTS "group_id" TEXT;
ALTER TABLE "locations" ADD COLUMN IF NOT EXISTS "template_id" TEXT;
ALTER TABLE "locations" ADD COLUMN IF NOT EXISTS "parent_location_id" TEXT;
ALTER TABLE "locations" ADD COLUMN IF NOT EXISTS "metadata" JSONB;

CREATE TABLE IF NOT EXISTS "location_configurations" (
    "id" TEXT NOT NULL,
    "location_id" TEXT NOT NULL,
    "allow_negative_stock" BOOLEAN NOT NULL DEFAULT false,
    "require_approval_adjustments" BOOLEAN NOT NULL DEFAULT false,
    "auto_reorder_enabled" BOOLEAN NOT NULL DEFAULT false,
    "reorder_threshold" DECIMAL(10,2),
    "requires_temperature_control" BOOLEAN NOT NULL DEFAULT false,
    "temperature_range_min" DECIMAL(5,2),
    "temperature_range_max" DECIMAL(5,2),
    "requires_humidity_control" BOOLEAN NOT NULL DEFAULT false,
    "humidity_range_min" DECIMAL(5,2),
    "humidity_range_max" DECIMAL(5,2),
    "requires_access_code" BOOLEAN NOT NULL DEFAULT false,
    "access_code" TEXT,
    "reporting_enabled" BOOLEAN NOT NULL DEFAULT true,
    "analytics_enabled" BOOLEAN NOT NULL DEFAULT true,
    "custom_fields" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "location_configurations_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "location_templates" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "location_type" "LocationType" NOT NULL,
    "default_name_prefix" TEXT,
    "default_code_prefix" TEXT,
    "default_description" TEXT,
    "configuration" JSONB NOT NULL,
    "include_address" BOOLEAN NOT NULL DEFAULT true,
    "include_contact" BOOLEAN NOT NULL DEFAULT true,
    "include_temperature_control" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_system" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "location_templates_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "location_groups" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT,
    "type" "LocationGroupType" NOT NULL,
    "parent_group_id" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "location_groups_pkey" PRIMARY KEY ("id")
);

-- CreateIndex (idempotent)
CREATE UNIQUE INDEX IF NOT EXISTS "location_configurations_location_id_key" ON "location_configurations"("location_id");
CREATE INDEX IF NOT EXISTS "location_templates_location_type_idx" ON "location_templates"("location_type");
CREATE INDEX IF NOT EXISTS "location_templates_is_active_idx" ON "location_templates"("is_active");
CREATE UNIQUE INDEX IF NOT EXISTS "location_groups_code_key" ON "location_groups"("code");
CREATE INDEX IF NOT EXISTS "location_groups_code_idx" ON "location_groups"("code");
CREATE INDEX IF NOT EXISTS "location_groups_type_idx" ON "location_groups"("type");
CREATE INDEX IF NOT EXISTS "location_groups_parent_group_id_idx" ON "location_groups"("parent_group_id");
CREATE INDEX IF NOT EXISTS "locations_group_id_idx" ON "locations"("group_id");
CREATE INDEX IF NOT EXISTS "locations_template_id_idx" ON "locations"("template_id");
CREATE INDEX IF NOT EXISTS "locations_parent_location_id_idx" ON "locations"("parent_location_id");

-- AddForeignKey (idempotent via DO blocks)
DO $$
BEGIN
    ALTER TABLE "location_configurations"
        ADD CONSTRAINT "location_configurations_location_id_fkey"
        FOREIGN KEY ("location_id") REFERENCES "locations"("id")
        ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
    ALTER TABLE "location_groups"
        ADD CONSTRAINT "location_groups_parent_group_id_fkey"
        FOREIGN KEY ("parent_group_id") REFERENCES "location_groups"("id")
        ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
    ALTER TABLE "locations"
        ADD CONSTRAINT "locations_group_id_fkey"
        FOREIGN KEY ("group_id") REFERENCES "location_groups"("id")
        ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
    ALTER TABLE "locations"
        ADD CONSTRAINT "locations_template_id_fkey"
        FOREIGN KEY ("template_id") REFERENCES "location_templates"("id")
        ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
    ALTER TABLE "locations"
        ADD CONSTRAINT "locations_parent_location_id_fkey"
        FOREIGN KEY ("parent_location_id") REFERENCES "locations"("id")
        ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

