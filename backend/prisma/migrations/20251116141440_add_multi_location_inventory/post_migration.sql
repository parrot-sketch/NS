-- Post-migration: Create default location and migrate existing stock
-- This script should be run after the main migration

-- Create default location for existing data
INSERT INTO "locations" ("id", "name", "code", "type", "description", "is_active", "is_default", "created_at", "updated_at")
SELECT
    gen_random_uuid(),
    'Main Warehouse',
    'WH-001',
    'WAREHOUSE',
    'Default warehouse location for existing inventory',
    true,
    true,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
WHERE NOT EXISTS (
    SELECT 1 FROM "locations" WHERE "is_default" = true
);

-- Migrate existing stock to default location
-- This creates inventory_location records for all existing products with stock
INSERT INTO "inventory_locations" (
    "id",
    "product_id",
    "location_id",
    "quantity",
    "reserved_quantity",
    "available_quantity",
    "created_at",
    "updated_at"
)
SELECT
    gen_random_uuid(),
    p.id,
    (SELECT id FROM "locations" WHERE "is_default" = true LIMIT 1),
    COALESCE(p.stock_quantity, 0),
    0,
    COALESCE(p.stock_quantity, 0),
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM "products" p
WHERE (p.stock_quantity > 0 OR p.stock_quantity IS NOT NULL)
  AND NOT EXISTS (
      SELECT 1 FROM "inventory_locations" il 
      WHERE il.product_id = p.id 
      AND il.location_id = (SELECT id FROM "locations" WHERE "is_default" = true LIMIT 1)
  );







