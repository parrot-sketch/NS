-- AlterTable
ALTER TABLE "dispatches" ADD COLUMN "source_location_id" TEXT;

-- AlterTable
ALTER TABLE "dispatch_items" ADD COLUMN "location_id" TEXT;

-- CreateIndex
CREATE INDEX "dispatches_source_location_id_idx" ON "dispatches"("source_location_id");

-- CreateIndex
CREATE INDEX "dispatch_items_location_id_idx" ON "dispatch_items"("location_id");

-- AddForeignKey
ALTER TABLE "dispatches" ADD CONSTRAINT "dispatches_source_location_id_fkey" FOREIGN KEY ("source_location_id") REFERENCES "locations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dispatch_items" ADD CONSTRAINT "dispatch_items_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE SET NULL ON UPDATE CASCADE;







