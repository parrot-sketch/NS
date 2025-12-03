-- AlterTable
ALTER TABLE "products" ADD COLUMN     "gtin" TEXT,
ADD COLUMN     "ndc" TEXT,
ADD COLUMN     "serial_number" TEXT,
ADD COLUMN     "udi" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "products_gtin_key" ON "products"("gtin");

-- CreateIndex
CREATE UNIQUE INDEX "products_ndc_key" ON "products"("ndc");

-- CreateIndex
CREATE UNIQUE INDEX "products_udi_key" ON "products"("udi");

-- CreateIndex
CREATE INDEX "products_gtin_idx" ON "products"("gtin");

-- CreateIndex
CREATE INDEX "products_ndc_idx" ON "products"("ndc");

-- CreateIndex
CREATE INDEX "products_udi_idx" ON "products"("udi");

