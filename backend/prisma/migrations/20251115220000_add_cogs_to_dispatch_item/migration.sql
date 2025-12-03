-- AlterTable: Add COGS tracking fields to DispatchItem
ALTER TABLE "dispatch_items" ADD COLUMN "unit_cost" DECIMAL(10,4);
ALTER TABLE "dispatch_items" ADD COLUMN "total_cost" DECIMAL(10,2);
-- Note: costing_method removed from dispatch_items - costing method is stored on Product model instead

