-- AlterTable: Add CostingMethod enum
CREATE TYPE "CostingMethod" AS ENUM ('FEFO', 'FIFO', 'LIFO', 'WEIGHTED_AVERAGE', 'SPECIFIC_ID', 'STANDARD_COST');

-- AlterTable: Add costing fields to Product
ALTER TABLE "products" ADD COLUMN "costing_method" "CostingMethod" NOT NULL DEFAULT 'FEFO';
ALTER TABLE "products" ADD COLUMN "standard_cost" DECIMAL(10,4);

-- AlterTable: Add cost tracking fields to InventoryLocation
ALTER TABLE "inventory_locations" ADD COLUMN "average_cost" DECIMAL(10,4);
ALTER TABLE "inventory_locations" ADD COLUMN "total_cost" DECIMAL(10,2);
ALTER TABLE "inventory_locations" ADD COLUMN "last_cost_update" TIMESTAMP(3);

-- AlterTable: Add cost fields to InventoryLot (CRITICAL for COGS calculation)
ALTER TABLE "inventory_lots" ADD COLUMN "unit_cost" DECIMAL(10,4) NOT NULL DEFAULT 0;
ALTER TABLE "inventory_lots" ADD COLUMN "total_cost" DECIMAL(10,2) NOT NULL DEFAULT 0;

-- AlterTable: Add inventoriable cost components to PurchaseReceiveItem
ALTER TABLE "purchase_receive_items" ADD COLUMN "shipping_cost" DECIMAL(10,2);
ALTER TABLE "purchase_receive_items" ADD COLUMN "handling_cost" DECIMAL(10,2);
ALTER TABLE "purchase_receive_items" ADD COLUMN "import_duty" DECIMAL(10,2);
ALTER TABLE "purchase_receive_items" ADD COLUMN "other_costs" DECIMAL(10,2);
ALTER TABLE "purchase_receive_items" ADD COLUMN "total_inventoriable_cost" DECIMAL(10,2) NOT NULL DEFAULT 0;
ALTER TABLE "purchase_receive_items" ADD COLUMN "unit_inventoriable_cost" DECIMAL(10,4) NOT NULL DEFAULT 0;

-- CreateIndex: Add index for costing method (for filtering/querying)
CREATE INDEX "products_costing_method_idx" ON "products"("costing_method");

