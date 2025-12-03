-- AlterTable
ALTER TABLE "sales_orders" ADD COLUMN "fulfillment_location_id" TEXT;

-- CreateIndex
CREATE INDEX "sales_orders_fulfillment_location_id_idx" ON "sales_orders"("fulfillment_location_id");

-- AddForeignKey
ALTER TABLE "sales_orders" ADD CONSTRAINT "sales_orders_fulfillment_location_id_fkey" FOREIGN KEY ("fulfillment_location_id") REFERENCES "locations"("id") ON DELETE SET NULL ON UPDATE CASCADE;
