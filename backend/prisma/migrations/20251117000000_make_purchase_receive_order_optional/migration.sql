-- Make PurchaseReceive.orderId optional (for direct receives without PO)
ALTER TABLE "purchase_receives" ALTER COLUMN "order_id" DROP NOT NULL;

-- Make PurchaseReceiveItem.orderItemId optional (for direct receives)
ALTER TABLE "purchase_receive_items" ALTER COLUMN "order_item_id" DROP NOT NULL;

-- Make PurchaseReceiveItem.quantityOrdered optional (for direct receives)
ALTER TABLE "purchase_receive_items" ALTER COLUMN "quantity_ordered" DROP NOT NULL;







