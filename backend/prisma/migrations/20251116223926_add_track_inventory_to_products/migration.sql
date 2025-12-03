-- Add trackInventory column to products table
ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "track_inventory" BOOLEAN NOT NULL DEFAULT true;

-- Create index for better query performance
CREATE INDEX IF NOT EXISTS "products_track_inventory_idx" ON "products"("track_inventory");

-- Update existing products: set trackInventory to true for all existing products
-- (Most products in medical inventory need tracking)
UPDATE "products" SET "track_inventory" = true WHERE "track_inventory" IS NULL;
