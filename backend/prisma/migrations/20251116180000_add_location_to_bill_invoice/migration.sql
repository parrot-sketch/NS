-- AlterTable
ALTER TABLE "bills" ADD COLUMN "location_id" TEXT;

-- AlterTable
ALTER TABLE "invoices" ADD COLUMN "location_id" TEXT;

-- CreateIndex
CREATE INDEX "bills_location_id_idx" ON "bills"("location_id");

-- CreateIndex
CREATE INDEX "invoices_location_id_idx" ON "invoices"("location_id");

-- AddForeignKey
ALTER TABLE "bills" ADD CONSTRAINT "bills_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoices" ADD CONSTRAINT "invoices_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE SET NULL ON UPDATE CASCADE;







