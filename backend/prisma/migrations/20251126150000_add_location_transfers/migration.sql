-- CreateEnum (idempotent)
DO $$ BEGIN
    CREATE TYPE "TransferStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'SHIPPED', 'IN_TRANSIT', 'RECEIVED', 'CANCELLED', 'PARTIAL');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- CreateTable (idempotent)
CREATE TABLE IF NOT EXISTS "location_transfers" (
    "id" TEXT NOT NULL,
    "transfer_number" TEXT NOT NULL,
    "source_location_id" TEXT NOT NULL,
    "destination_location_id" TEXT NOT NULL,
    "status" "TransferStatus" NOT NULL DEFAULT 'PENDING',
    "requested_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "requested_by_id" TEXT NOT NULL,
    "request_reason" TEXT,
    "request_notes" TEXT,
    "requires_approval" BOOLEAN NOT NULL DEFAULT false,
    "approved_date" TIMESTAMP(3),
    "approved_by_id" TEXT,
    "approval_notes" TEXT,
    "rejected_reason" TEXT,
    "shipped_date" TIMESTAMP(3),
    "shipped_by_id" TEXT,
    "received_date" TIMESTAMP(3),
    "received_by_id" TEXT,
    "received_notes" TEXT,
    "tracking_number" TEXT,
    "carrier" TEXT,
    "estimated_arrival" TIMESTAMP(3),
    "internal_notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "location_transfers_pkey" PRIMARY KEY ("id")
);

-- CreateTable (idempotent)
CREATE TABLE IF NOT EXISTS "location_transfer_items" (
    "id" TEXT NOT NULL,
    "transfer_id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "received_quantity" INTEGER NOT NULL DEFAULT 0,
    "unit_cost" DECIMAL(10,4),
    "total_cost" DECIMAL(10,2),
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "location_transfer_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable (idempotent)
CREATE TABLE IF NOT EXISTS "location_transfer_item_lots" (
    "id" TEXT NOT NULL,
    "transfer_item_id" TEXT NOT NULL,
    "lot_id" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "received_quantity" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "location_transfer_item_lots_pkey" PRIMARY KEY ("id")
);

-- CreateIndex (idempotent)
CREATE UNIQUE INDEX IF NOT EXISTS "location_transfers_transfer_number_key" ON "location_transfers"("transfer_number");

-- CreateIndex (idempotent)
CREATE INDEX IF NOT EXISTS "location_transfers_source_location_id_idx" ON "location_transfers"("source_location_id");

-- CreateIndex (idempotent)
CREATE INDEX IF NOT EXISTS "location_transfers_destination_location_id_idx" ON "location_transfers"("destination_location_id");

-- CreateIndex (idempotent)
CREATE INDEX IF NOT EXISTS "location_transfers_status_idx" ON "location_transfers"("status");

-- CreateIndex (idempotent)
CREATE INDEX IF NOT EXISTS "location_transfers_transfer_number_idx" ON "location_transfers"("transfer_number");

-- CreateIndex (idempotent)
CREATE INDEX IF NOT EXISTS "location_transfers_requested_date_idx" ON "location_transfers"("requested_date");

-- CreateIndex (idempotent)
CREATE INDEX IF NOT EXISTS "location_transfers_requested_by_id_idx" ON "location_transfers"("requested_by_id");

-- CreateIndex (idempotent)
CREATE INDEX IF NOT EXISTS "location_transfer_items_transfer_id_idx" ON "location_transfer_items"("transfer_id");

-- CreateIndex (idempotent)
CREATE INDEX IF NOT EXISTS "location_transfer_items_product_id_idx" ON "location_transfer_items"("product_id");

-- CreateIndex (idempotent)
CREATE INDEX IF NOT EXISTS "location_transfer_item_lots_transfer_item_id_idx" ON "location_transfer_item_lots"("transfer_item_id");

-- CreateIndex (idempotent)
CREATE INDEX IF NOT EXISTS "location_transfer_item_lots_lot_id_idx" ON "location_transfer_item_lots"("lot_id");

-- AddForeignKey (idempotent)
DO $$ BEGIN
    ALTER TABLE "location_transfers" ADD CONSTRAINT "location_transfers_source_location_id_fkey" FOREIGN KEY ("source_location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE "location_transfers" ADD CONSTRAINT "location_transfers_destination_location_id_fkey" FOREIGN KEY ("destination_location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE "location_transfers" ADD CONSTRAINT "location_transfers_requested_by_id_fkey" FOREIGN KEY ("requested_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE "location_transfers" ADD CONSTRAINT "location_transfers_approved_by_id_fkey" FOREIGN KEY ("approved_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE "location_transfers" ADD CONSTRAINT "location_transfers_shipped_by_id_fkey" FOREIGN KEY ("shipped_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE "location_transfers" ADD CONSTRAINT "location_transfers_received_by_id_fkey" FOREIGN KEY ("received_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE "location_transfer_items" ADD CONSTRAINT "location_transfer_items_transfer_id_fkey" FOREIGN KEY ("transfer_id") REFERENCES "location_transfers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE "location_transfer_items" ADD CONSTRAINT "location_transfer_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE "location_transfer_item_lots" ADD CONSTRAINT "location_transfer_item_lots_transfer_item_id_fkey" FOREIGN KEY ("transfer_item_id") REFERENCES "location_transfer_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TABLE "location_transfer_item_lots" ADD CONSTRAINT "location_transfer_item_lots_lot_id_fkey" FOREIGN KEY ("lot_id") REFERENCES "inventory_lots"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

