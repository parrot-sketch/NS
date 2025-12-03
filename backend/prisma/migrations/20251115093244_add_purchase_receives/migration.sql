-- CreateEnum
CREATE TYPE "ReceiveStatus" AS ENUM ('PENDING', 'COMPLETED', 'CANCELLED');

-- CreateTable
CREATE TABLE "purchase_receives" (
    "id" TEXT NOT NULL,
    "receive_number" TEXT NOT NULL,
    "order_id" TEXT NOT NULL,
    "status" "ReceiveStatus" NOT NULL DEFAULT 'PENDING',
    "receive_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notes" TEXT,
    "created_by_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "purchase_receives_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "purchase_receive_items" (
    "id" TEXT NOT NULL,
    "receive_id" TEXT NOT NULL,
    "order_item_id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "quantity_ordered" INTEGER NOT NULL,
    "quantity_received" INTEGER NOT NULL,
    "unit_price" DECIMAL(10,2) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "purchase_receive_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "purchase_receives_receive_number_key" ON "purchase_receives"("receive_number");

-- CreateIndex
CREATE INDEX "purchase_receives_order_id_idx" ON "purchase_receives"("order_id");

-- CreateIndex
CREATE INDEX "purchase_receives_status_idx" ON "purchase_receives"("status");

-- CreateIndex
CREATE INDEX "purchase_receives_receive_number_idx" ON "purchase_receives"("receive_number");

-- CreateIndex
CREATE INDEX "purchase_receives_receive_date_idx" ON "purchase_receives"("receive_date");

-- CreateIndex
CREATE INDEX "purchase_receive_items_receive_id_idx" ON "purchase_receive_items"("receive_id");

-- CreateIndex
CREATE INDEX "purchase_receive_items_order_item_id_idx" ON "purchase_receive_items"("order_item_id");

-- CreateIndex
CREATE INDEX "purchase_receive_items_product_id_idx" ON "purchase_receive_items"("product_id");

-- AddForeignKey
ALTER TABLE "purchase_receives" ADD CONSTRAINT "purchase_receives_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_receives" ADD CONSTRAINT "purchase_receives_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_receive_items" ADD CONSTRAINT "purchase_receive_items_receive_id_fkey" FOREIGN KEY ("receive_id") REFERENCES "purchase_receives"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_receive_items" ADD CONSTRAINT "purchase_receive_items_order_item_id_fkey" FOREIGN KEY ("order_item_id") REFERENCES "order_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_receive_items" ADD CONSTRAINT "purchase_receive_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
