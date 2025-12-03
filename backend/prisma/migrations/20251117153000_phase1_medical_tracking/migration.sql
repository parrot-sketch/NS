-- CreateEnum
CREATE TYPE "ControlledSubstanceSchedule" AS ENUM ('SCHEDULE_I', 'SCHEDULE_II', 'SCHEDULE_III', 'SCHEDULE_IV', 'SCHEDULE_V');

-- CreateEnum
CREATE TYPE "SterilizationStatus" AS ENUM ('NOT_REQUIRED', 'REQUIRED', 'STERILIZED', 'EXPIRED', 'FAILED');

-- CreateEnum
CREATE TYPE "SterilizationMethod" AS ENUM ('STEAM', 'GAS', 'PLASMA', 'UV', 'CHEMICAL', 'OTHER');

-- CreateEnum
CREATE TYPE "TemperatureSource" AS ENUM ('MANUAL', 'SENSOR', 'IMPORTED');

-- CreateEnum
CREATE TYPE "TemperatureUnit" AS ENUM ('CELSIUS', 'FAHRENHEIT');

-- DropForeignKey
ALTER TABLE "purchase_receive_items" DROP CONSTRAINT "purchase_receive_items_order_item_id_fkey";

-- DropForeignKey
ALTER TABLE "purchase_receives" DROP CONSTRAINT "purchase_receives_order_id_fkey";

-- Use IF EXISTS so this migration works cleanly on fresh/shadow databases
DROP INDEX IF EXISTS "products_track_inventory_idx";

-- AlterTable
ALTER TABLE "inventory_lots" ADD COLUMN     "last_sterilized_at" TIMESTAMP(3),
ADD COLUMN     "sterilization_status" "SterilizationStatus" NOT NULL DEFAULT 'NOT_REQUIRED';

-- AlterTable
ALTER TABLE "products" ADD COLUMN     "dea_schedule" "ControlledSubstanceSchedule",
ADD COLUMN     "is_controlled_substance" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "requires_double_witness" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "sterilization_events" (
    "id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "lot_id" TEXT NOT NULL,
    "location_id" TEXT NOT NULL,
    "method" "SterilizationMethod" NOT NULL,
    "technician_id" TEXT,
    "sterilized_at" TIMESTAMP(3) NOT NULL,
    "next_due_at" TIMESTAMP(3),
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sterilization_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "temperature_readings" (
    "id" TEXT NOT NULL,
    "location_id" TEXT NOT NULL,
    "recorded_at" TIMESTAMP(3) NOT NULL,
    "source" "TemperatureSource" NOT NULL DEFAULT 'MANUAL',
    "temperature" DECIMAL(6,2) NOT NULL,
    "unit" "TemperatureUnit" NOT NULL DEFAULT 'CELSIUS',
    "humidity" DECIMAL(5,2),
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "temperature_readings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "sterilization_events_product_id_idx" ON "sterilization_events"("product_id");

-- CreateIndex
CREATE INDEX "sterilization_events_lot_id_idx" ON "sterilization_events"("lot_id");

-- CreateIndex
CREATE INDEX "sterilization_events_location_id_idx" ON "sterilization_events"("location_id");

-- CreateIndex
CREATE INDEX "sterilization_events_sterilized_at_idx" ON "sterilization_events"("sterilized_at");

-- CreateIndex
CREATE INDEX "temperature_readings_location_id_idx" ON "temperature_readings"("location_id");

-- CreateIndex
CREATE INDEX "temperature_readings_recorded_at_idx" ON "temperature_readings"("recorded_at");

-- AddForeignKey
ALTER TABLE "purchase_receives" ADD CONSTRAINT "purchase_receives_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_receive_items" ADD CONSTRAINT "purchase_receive_items_order_item_id_fkey" FOREIGN KEY ("order_item_id") REFERENCES "order_items"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sterilization_events" ADD CONSTRAINT "sterilization_events_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sterilization_events" ADD CONSTRAINT "sterilization_events_lot_id_fkey" FOREIGN KEY ("lot_id") REFERENCES "inventory_lots"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sterilization_events" ADD CONSTRAINT "sterilization_events_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sterilization_events" ADD CONSTRAINT "sterilization_events_technician_id_fkey" FOREIGN KEY ("technician_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "temperature_readings" ADD CONSTRAINT "temperature_readings_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

