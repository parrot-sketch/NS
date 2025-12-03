-- Check if CostingMethod enum exists, create if not
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'CostingMethod') THEN
        CREATE TYPE "CostingMethod" AS ENUM ('FEFO', 'FIFO', 'LIFO', 'WEIGHTED_AVERAGE', 'SPECIFIC_ID', 'STANDARD_COST');
    END IF;
END $$;

-- Add costing_method column if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'products' AND column_name = 'costing_method'
    ) THEN
        ALTER TABLE "products" ADD COLUMN "costing_method" "CostingMethod" NOT NULL DEFAULT 'FEFO';
    END IF;
END $$;

-- Add standard_cost column if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'products' AND column_name = 'standard_cost'
    ) THEN
        ALTER TABLE "products" ADD COLUMN "standard_cost" DECIMAL(10,4);
    END IF;
END $$;

-- Create index if it doesn't exist
CREATE INDEX IF NOT EXISTS "products_costing_method_idx" ON "products"("costing_method");










