/*
  Warnings:

  - Added the required column `location_id` to the `inventory_adjustment_items` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "LocationGroupType" AS ENUM ('FACILITY', 'REGION', 'DEPARTMENT', 'CUSTOM');

-- AlterTable
ALTER TABLE "inventory_adjustment_items" ADD COLUMN     "location_id" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "locations" ADD COLUMN     "group_id" TEXT,
ADD COLUMN     "metadata" JSONB,
ADD COLUMN     "parent_location_id" TEXT,
ADD COLUMN     "template_id" TEXT;

-- CreateTable
CREATE TABLE "location_configurations" (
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

-- CreateTable
CREATE TABLE "location_templates" (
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

-- CreateTable
CREATE TABLE "location_groups" (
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

-- CreateIndex
CREATE UNIQUE INDEX "location_configurations_location_id_key" ON "location_configurations"("location_id");

-- CreateIndex
CREATE INDEX "location_templates_location_type_idx" ON "location_templates"("location_type");

-- CreateIndex
CREATE INDEX "location_templates_is_active_idx" ON "location_templates"("is_active");

-- CreateIndex
CREATE UNIQUE INDEX "location_groups_code_key" ON "location_groups"("code");

-- CreateIndex
CREATE INDEX "location_groups_code_idx" ON "location_groups"("code");

-- CreateIndex
CREATE INDEX "location_groups_type_idx" ON "location_groups"("type");

-- CreateIndex
CREATE INDEX "location_groups_parent_group_id_idx" ON "location_groups"("parent_group_id");

-- CreateIndex
CREATE INDEX "inventory_adjustment_items_location_id_idx" ON "inventory_adjustment_items"("location_id");

-- CreateIndex
CREATE INDEX "locations_group_id_idx" ON "locations"("group_id");

-- CreateIndex
CREATE INDEX "locations_template_id_idx" ON "locations"("template_id");

-- CreateIndex
CREATE INDEX "locations_parent_location_id_idx" ON "locations"("parent_location_id");

-- AddForeignKey
ALTER TABLE "locations" ADD CONSTRAINT "locations_group_id_fkey" FOREIGN KEY ("group_id") REFERENCES "location_groups"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "locations" ADD CONSTRAINT "locations_template_id_fkey" FOREIGN KEY ("template_id") REFERENCES "location_templates"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "locations" ADD CONSTRAINT "locations_parent_location_id_fkey" FOREIGN KEY ("parent_location_id") REFERENCES "locations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "location_configurations" ADD CONSTRAINT "location_configurations_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "location_groups" ADD CONSTRAINT "location_groups_parent_group_id_fkey" FOREIGN KEY ("parent_group_id") REFERENCES "location_groups"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_adjustment_items" ADD CONSTRAINT "inventory_adjustment_items_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
