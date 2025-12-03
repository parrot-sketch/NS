# 📦 Inventory System Architecture
## How Purchase Receives Connect to Inventory

## 🏗️ Current Inventory Architecture

### **1. Core Inventory Model (Product Level)**

```
Product Model
├── stockQuantity (Int) - Current stock on hand
├── minStockLevel (Int) - Alert threshold
├── maxStockLevel (Int?) - Maximum capacity
└── inventoryAccountId (String?) - Financial account for inventory asset
```

**Current State:**
- ✅ Stock quantity is stored directly on Product
- ✅ Stock is displayed in Items List and Item Details
- ✅ Stock can be set manually when creating/editing items
- ✅ Min/Max stock levels are tracked

**Limitations:**
- ❌ No multi-location inventory (all stock is global)
- ❌ No reserved quantity tracking
- ❌ No batch/lot tracking per transaction
- ❌ No expiry date tracking per batch

---

### **2. Inventory Transaction System**

```
InventoryTransaction Model
├── productId - Which product
├── type - INBOUND | OUTBOUND | ADJUSTMENT | TRANSFER | EXPIRED | DAMAGED
├── quantity - How much changed
├── reason - Why (e.g., "Purchase Receive", "Sale", "Adjustment")
├── referenceId - Link to source (Order ID, Receive ID, etc.)
└── performedById - Who did it
```

**Current State:**
- ✅ Transaction model exists in database
- ✅ Purchase Receives create INBOUND transactions
- ✅ Transactions are created when receives are created/deleted
- ❌ **No frontend UI to view transactions**
- ❌ **No transaction history per product**
- ❌ **No transaction reports**

---

## 🔄 How Purchase Receives Connect to Inventory

### **Current Flow (What We've Built):**

```
1. User Creates Purchase Order
   └── Order Status: PENDING
   └── No inventory change yet

2. User Creates Purchase Receive
   ├── Selects Purchase Order
   ├── Specifies quantities received
   └── On Save:
       ├── ✅ Updates Product.stockQuantity (increment)
       ├── ✅ Creates InventoryTransaction (INBOUND)
       ├── ✅ Updates Order Status (PENDING → ORDERED → RECEIVED)
       └── ✅ Links transaction to Receive ID

3. Inventory Automatically Updated
   └── Product.stockQuantity += quantityReceived
   └── Transaction recorded for audit trail
```

### **Backend Implementation (Already Done):**

```typescript
// In PurchaseReceiveService.updateInventory()
private async updateInventory(
  items: Array<{ productId: string; quantity: number }>,
  userId: string,
  receiveId: string,
): Promise<void> {
  for (const item of items) {
    // 1. Update product stock quantity
    await this.prisma.product.update({
      where: { id: item.productId },
      data: {
        stockQuantity: {
          increment: item.quantity, // Atomic increment
        },
      },
    });

    // 2. Create inventory transaction (audit trail)
    await this.prisma.inventoryTransaction.create({
      data: {
        productId: item.productId,
        type: TransactionType.INBOUND,
        quantity: item.quantity,
        reason: 'Purchase Receive',
        referenceId: receiveId, // Links back to receive
        performedById: userId,
      },
    });
  }
}
```

---

## 📊 Inventory Data Flow Diagram

```
┌─────────────────┐
│ Purchase Order  │
│  (Order Items)  │
└────────┬────────┘
         │
         │ User creates receive
         ▼
┌─────────────────┐
│ Purchase Receive │
│  (Receive Items) │
└────────┬────────┘
         │
         │ Backend processes
         ▼
    ┌────┴────┐
    │         │
    ▼         ▼
┌─────────┐ ┌──────────────────────┐
│Product  │ │InventoryTransaction  │
│stockQty │ │  - Type: INBOUND     │
│  += qty │ │  - Reason: Receive   │
└─────────┘ │  - Reference: Receive│
            └──────────────────────┘
```

---

## 🔍 What's Currently Working

### ✅ **Automatic Stock Updates**
- When you create a Purchase Receive, stock quantity is automatically incremented
- Uses atomic `increment` operation (thread-safe)
- No manual stock updates needed

### ✅ **Transaction Audit Trail**
- Every receive creates an InventoryTransaction record
- Links back to the receive (referenceId)
- Tracks who performed the action (performedById)
- Tracks when it happened (createdAt)

### ✅ **Order Status Updates**
- Order status updates based on receive progress
- PENDING/APPROVED → ORDERED (when first receive created)
- ORDERED → RECEIVED (when fully received)

### ✅ **Stock Display**
- Stock quantity shown in Items List
- Stock quantity shown in Item Details page
- Low stock warnings (when below minStockLevel)

---

## ❌ What's Missing (Inventory Features)

### **1. Inventory Transaction UI** (HIGH PRIORITY)
**Problem:** No way to view inventory history
**Needed:**
- Transaction history page (`/inventory/transactions`)
- Filter by product, type, date range
- View transaction details
- Link to source (receive, order, adjustment)

**Example:**
```
Transaction History
├── Product: Aspirin 100mg
├── Type: INBOUND
├── Quantity: +50
├── Reason: Purchase Receive
├── Reference: PR-2025-11-0001
├── Performed By: John Doe
└── Date: Nov 15, 2025 10:30 AM
```

### **2. Inventory Adjustments** (HIGH PRIORITY)
**Problem:** Can't manually correct stock discrepancies
**Needed:**
- Adjustment form (`/inventory/adjustments/new`)
- Reason selection (damaged, expired, found, etc.)
- Transaction type: ADJUSTMENT
- Stock correction (increase or decrease)

**Use Cases:**
- Found stock that wasn't recorded
- Damaged goods write-off
- Expired items removal
- Stock count corrections

### **3. Stock Movement Reports** (MEDIUM PRIORITY)
**Problem:** No visibility into stock movements
**Needed:**
- Stock movement report
- Inbound vs Outbound analysis
- Product movement history
- Date range filtering

### **4. Low Stock Alerts** (MEDIUM PRIORITY)
**Problem:** No automated alerts
**Needed:**
- Dashboard widget showing low stock items
- Email/notification when stock falls below min
- Bulk stock level updates

### **5. Multi-Location Inventory** (FUTURE)
**Problem:** All stock is global (no warehouse tracking)
**Needed:**
- Location model (Warehouse, Store, etc.)
- InventoryLocation model (product + location + quantity)
- Location-specific stock levels
- Transfer between locations

### **6. Batch/Lot Tracking** (FUTURE)
**Problem:** No batch-level tracking
**Needed:**
- Batch number per transaction
- Expiry date per batch
- FIFO/LIFO tracking
- Batch-specific stock levels

---

## 🔗 Integration Points

### **Purchase Receives → Inventory**
✅ **Working:**
- Stock quantity updates automatically
- Transactions created
- Audit trail maintained

### **Sales Orders → Inventory** (NOT YET IMPLEMENTED)
❌ **Missing:**
- When sales order is fulfilled, stock should decrease
- OUTBOUND transactions should be created
- Stock reservation for pending orders

### **Inventory Adjustments → Inventory** (NOT YET IMPLEMENTED)
❌ **Missing:**
- Manual stock corrections
- ADJUSTMENT transactions
- Reason tracking

### **Transfers → Inventory** (NOT YET IMPLEMENTED)
❌ **Missing:**
- Move stock between locations
- TRANSFER transactions
- Location-specific tracking

---

## 📋 Recommended Next Steps

### **Phase 1: Complete Inventory Visibility** (HIGH PRIORITY)

1. **Inventory Transactions List** (`/inventory/transactions`)
   - View all transactions
   - Filter by product, type, date
   - Link to source documents
   - Export functionality

2. **Product Transaction History** (`/items/[id]/transactions`)
   - Show all transactions for a specific product
   - Visual timeline
   - Running stock balance
   - Filter by type

### **Phase 2: Inventory Adjustments** (HIGH PRIORITY)

3. **Inventory Adjustments Module**
   - Create adjustment form
   - Reason selection
   - Stock correction
   - Transaction creation

### **Phase 3: Inventory Reports** (MEDIUM PRIORITY)

4. **Stock Movement Report**
5. **Low Stock Report**
6. **Inventory Valuation Report**

---

## 💡 Key Insights

### **What's Working Well:**
1. ✅ **Automatic Updates** - No manual stock entry needed
2. ✅ **Audit Trail** - Every change is recorded
3. ✅ **Atomic Operations** - Thread-safe stock updates
4. ✅ **Reference Linking** - Transactions link back to source

### **What Needs Attention:**
1. ❌ **Visibility** - Can't see transaction history
2. ❌ **Manual Corrections** - No adjustment mechanism
3. ❌ **Sales Integration** - Stock doesn't decrease on sales
4. ❌ **Reporting** - No inventory reports

### **Architecture Strengths:**
- **Transaction-based** - All changes are recorded
- **Reference-linked** - Can trace back to source
- **Type-safe** - Clear transaction types
- **Auditable** - Full history maintained

---

## 🎯 Summary

**Current State:**
- ✅ Purchase Receives automatically update inventory
- ✅ Transactions are created and stored
- ✅ Stock quantities are accurate
- ❌ No UI to view transactions
- ❌ No way to manually adjust stock
- ❌ No inventory reports

**The Connection:**
Purchase Receives → `updateInventory()` → Product.stockQuantity += quantity → InventoryTransaction created

**What's Next:**
1. Build Inventory Transactions UI (visibility)
2. Build Inventory Adjustments (manual corrections)
3. Integrate Sales Orders (stock decreases)
4. Build Inventory Reports (analytics)

The foundation is solid - we just need to add visibility and manual control!



