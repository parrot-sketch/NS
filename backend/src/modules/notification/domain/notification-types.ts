/**
 * Canonical notification event types used across the system.
 * These are simple string constants to keep producers/consumers in sync.
 */

export const NotificationEventType = {
  // Inventory & stock
  INVENTORY_LOW_STOCK: 'inventory.low_stock',
  INVENTORY_ADJUSTMENT_CREATED: 'inventory.adjustment.created',
  INVENTORY_ADJUSTMENT_APPROVED: 'inventory.adjustment.approved',
  INVENTORY_ADJUSTMENT_REJECTED: 'inventory.adjustment.rejected',

  // Expenses & purchases
  EXPENSE_CREATED: 'expense.created',
  EXPENSE_UPDATED: 'expense.updated',
  EXPENSE_APPROVED: 'expense.approved',
  EXPENSE_DELETED: 'expense.deleted',

  // Bills & AP (placeholders for future use)
  BILL_DUE_SOON: 'bill.due_soon',
  BILL_OVERDUE: 'bill.overdue',
} as const;

export type NotificationEventTypeKey = keyof typeof NotificationEventType;
export type NotificationEventTypeValue = (typeof NotificationEventType)[NotificationEventTypeKey];

