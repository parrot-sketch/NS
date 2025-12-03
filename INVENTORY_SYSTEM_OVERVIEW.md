# 🏥 Medical Inventory Management System - Comprehensive Overview

## 📋 Table of Contents
1. [System Architecture](#system-architecture)
2. [Core Data Model](#core-data-model)
3. [Business Logic Flow](#business-logic-flow)
4. [Feature Modules](#feature-modules)
5. [How Product/Item Data Powers Inventory Operations](#how-productitem-data-powers-inventory-operations)
6. [Inventory Transaction Types](#inventory-transaction-types)
7. [Order Management Workflow](#order-management-workflow)
8. [Reporting & Analytics](#reporting--analytics)

---

## 🏗️ System Architecture

### Technology Stack
- **Frontend**: Next.js 14+ (React), TypeScript, Tailwind CSS
- **Backend**: NestJS (Node.js), TypeScript, Prisma ORM
- **Database**: PostgreSQL
- **Authentication**: JWT with refresh tokens

### Core Principles
1. **Medical Compliance**: GTIN, NDC, UDI tracking for healthcare regulations
2. **Audit Trail**: Complete history of all inventory movements
3. **Role-Based Access**: ADMIN, MANAGER, STAFF, VIEWER permissions
4. **Real-Time Tracking**: Stock levels updated immediately on transactions

---

## 📊 Core Data Model

### 1. **Product/Item** (Central Entity)
The Product model is the heart of the inventory system. Every physical item or service in your inventory is a Product.

**Key Fields:**
- **Identifiers**: `sku` (unique), `gtin`, `ndc`, `udi`, `serialNumber`
- **Stock Management**: `stockQuantity`, `minStockLevel`, `maxStockLevel`
- **Pricing**: `unitPrice`
- **Relationships**: `categoryId`, `brandId`, `manufacturerId`, `unitOfMeasureId`
- **Lifecycle**: `expiryDate`, `batchNumber`, `status`

**How It's Used:**
- Every inventory transaction references a Product
- Stock levels are maintained per Product
- Reorder alerts based on `minStockLevel`
- Expiry tracking via `expiryDate`

### 2. **InventoryTransaction** (Movement History)
Every change to inventory quantity is recorded as a transaction.

**Transaction Types:**
- `INBOUND`: Stock received (from orders, adjustments)
- `OUTBOUND`: Stock removed (sales, usage, transfers)
- `ADJUSTMENT`: Manual corrections
- `TRANSFER`: Movement between locations
- `EXPIRED`: Items past expiry date
- `DAMAGED`: Items marked as damaged

**Key Fields:**
- `productId`: Which product
- `type`: Transaction type
- `quantity`: Amount changed (+ or -)
- `reason`: Why the change occurred
- `referenceId`: Links to Order, Adjustment, etc.
- `performedById`: Who made the change

**Business Logic:**
```typescript
// When creating a transaction:
1. Create InventoryTransaction record
2. Update Product.stockQuantity:
   - INBOUND: stockQuantity += quantity
   - OUTBOUND: stockQuantity -= quantity
   - ADJUSTMENT: stockQuantity = newValue
3. Check if stockQuantity < minStockLevel → trigger alert
4. Log to AuditLog
```

### 3. **Order & OrderItem** (Procurement)
Purchase orders from suppliers to restock inventory.

**Order Lifecycle:**
1. `PENDING` → Order created, awaiting approval
2. `APPROVED` → Approved, ready to send to supplier
3. `ORDERED` → Sent to supplier
4. `IN_TRANSIT` → Shipped, on the way
5. `RECEIVED` → Items received, inventory updated
6. `CANCELLED` → Order cancelled

**OrderItem Fields:**
- `productId`: Which product to order
- `quantity`: How many to order
- `unitPrice`: Price per unit at time of order
- `totalPrice`: quantity × unitPrice

**Business Logic:**
```typescript
// When order status changes to RECEIVED:
1. For each OrderItem:
   - Create INBOUND InventoryTransaction
   - Update Product.stockQuantity
   - Update Product.unitPrice (optional: update with new cost)
2. Update Order.status = RECEIVED
3. Generate audit log
```

### 4. **Supplier** (Vendor Management)
Companies you purchase from.

**Key Fields:**
- Contact information (email, phone, address)
- `status`: ACTIVE, INACTIVE, SUSPENDED
- `rating`: Performance rating

**How It's Used:**
- Linked to Orders (which supplier to order from)
- Preferred vendor tracking per product
- Supplier performance reports

### 5. **Category, Brand, Manufacturer, UnitOfMeasure** (Reference Data)
Structured data for better organization and reporting.

**Category:**
- Hierarchical (parent/child relationships)
- Used for filtering, reporting, organization
- Example: "MEDICATION" → "ANTIBIOTICS" → "PENICILLIN"

**Brand:**
- Product branding (e.g., "Johnson & Johnson")
- Compliance tracking (FDA, ISO certifications)

**Manufacturer:**
- Full manufacturer details
- FDA registration numbers
- Compliance status tracking

**UnitOfMeasure:**
- Standardized units (PCS, BOX, PK, etc.)
- Conversion factors for different unit types
- Ensures consistency across products

### 6. **AuditLog** (Compliance & History)
Complete audit trail of all system actions.

**Tracks:**
- Who did what (userId)
- What resource (Product, Order, etc.)
- What action (CREATE, UPDATE, DELETE)
- When (timestamp)
- Changes (before/after for updates)
- IP address, user agent

**Compliance Use:**
- FDA audit requirements
- Internal compliance reviews
- Security monitoring
- Change history for troubleshooting

---

## 🔄 Business Logic Flow

### Scenario 1: Adding New Product to Inventory

```
1. User creates Product via ItemForm
   → Product record created with:
     - Basic info (name, SKU, description)
     - Stock levels (stockQuantity = 0 initially)
     - Pricing (unitPrice)
     - Relationships (category, brand, manufacturer)
     - Medical identifiers (GTIN, NDC, UDI)

2. If initial stock exists:
   → Create INBOUND InventoryTransaction
   → Update Product.stockQuantity
   → Log to AuditLog

3. System checks:
   → Is stockQuantity < minStockLevel? → Alert
   → Is expiryDate approaching? → Alert
```

### Scenario 2: Receiving Purchase Order

```
1. Order created (status: PENDING)
   → OrderItems specify products and quantities

2. Order approved (status: APPROVED → ORDERED)
   → Sent to supplier

3. Order received (status: RECEIVED)
   → For each OrderItem:
     a. Create INBOUND InventoryTransaction
     b. Update Product.stockQuantity += quantity
     c. Update Product.unitPrice (optional: new cost)
   → Generate receipt documentation
   → Update AuditLog
```

### Scenario 3: Inventory Adjustment

```
1. Physical count reveals discrepancy
   → User creates Inventory Adjustment

2. System processes adjustment:
   → Calculate difference: actualCount - stockQuantity
   → Create ADJUSTMENT InventoryTransaction
   → Update Product.stockQuantity = actualCount
   → Record reason (e.g., "Physical count - found 5 extra units")
   → Log to AuditLog
```

### Scenario 4: Low Stock Alert

```
1. System monitors all Products:
   → Check: stockQuantity < minStockLevel

2. Alert generated:
   → Show in dashboard
   → Send notification (if configured)
   → Suggest creating Purchase Order

3. User creates Purchase Order:
   → Suggested quantity: maxStockLevel - stockQuantity
   → Pre-fill with preferred supplier
```

### Scenario 5: Expired Items

```
1. System checks expiryDate:
   → Find Products where expiryDate < today

2. Mark as expired:
   → Update Product.status = EXPIRED
   → Create EXPIRED InventoryTransaction
   → Remove from available stock (or flag)
   → Generate compliance report
```

---

## 📦 Feature Modules

### 1. **Items Module** (Current Implementation)
**Purpose**: Manage product catalog

**Features:**
- ✅ Create/Edit/Delete products
- ✅ Product lookup by GTIN/NDC/UDI
- ✅ Barcode scanning
- ✅ Category, Brand, Manufacturer management
- ✅ Stock level tracking
- ✅ Expiry date management

**Data Collected:**
- Basic info (name, SKU, description)
- Medical identifiers (GTIN, NDC, UDI, serial number)
- Stock levels (current, min, max)
- Pricing (unit price)
- Relationships (category, brand, manufacturer, unit of measure)
- Lifecycle (expiry date, batch number, status)

**How It Powers Inventory:**
- Every transaction requires a Product
- Stock levels maintained per Product
- Reorder points trigger purchase orders
- Expiry tracking prevents expired items from being used

### 2. **Inventory Module** (Planned)
**Purpose**: Real-time inventory management

**Features:**
- Inventory adjustments (manual corrections)
- Stock transfers (between locations)
- Low stock alerts
- Expiry alerts
- Stock movement history
- Inventory valuation reports

**Business Logic:**
```typescript
// Inventory Adjustment
1. User selects Product
2. Enters actual count
3. System calculates difference
4. Creates ADJUSTMENT transaction
5. Updates stockQuantity
6. Records reason and user

// Stock Transfer
1. User selects Product and quantity
2. Selects source and destination locations
3. Creates two transactions:
   - OUTBOUND from source
   - INBOUND to destination
4. Updates stockQuantity for both locations
```

### 3. **Purchases Module** (Planned)
**Purpose**: Manage procurement from suppliers

**Features:**
- Supplier management
- Purchase order creation
- Order approval workflow
- Receiving goods
- Bill management
- Payment tracking

**Workflow:**
```
1. Low stock alert → Create Purchase Order
2. Select supplier → Add products/quantities
3. Submit for approval (if required)
4. Send to supplier
5. Receive goods → Update inventory
6. Receive bill → Record payment
```

**Data Flow:**
- Purchase Order → OrderItems → InventoryTransaction (INBOUND) → Product.stockQuantity

### 4. **Sales Module** (Future)
**Purpose**: Track sales and customer orders

**Features:**
- Customer management
- Sales orders
- Invoices
- Payments received
- Sales returns

**Inventory Impact:**
- Sales order → OUTBOUND transaction → Decrease stockQuantity
- Sales return → INBOUND transaction → Increase stockQuantity

### 5. **Reports Module** (Planned)
**Purpose**: Analytics and insights

**Report Types:**
- **Inventory Reports:**
  - Current stock levels
  - Low stock items
  - Expired items
  - Stock movement history
  - Inventory valuation (FIFO, LIFO, Average)
  
- **Purchase Reports:**
  - Purchase history by supplier
  - Order status overview
  - Cost analysis
  
- **Transaction Reports:**
  - All inventory movements
  - User activity
  - Compliance audit trail

---

## 🎯 How Product/Item Data Powers Inventory Operations

### 1. **Stock Level Management**
```
Product.stockQuantity = Current available quantity
Product.minStockLevel = Reorder point
Product.maxStockLevel = Maximum desired quantity

When stockQuantity < minStockLevel:
  → Generate low stock alert
  → Suggest reorder quantity = maxStockLevel - stockQuantity
```

### 2. **Transaction Processing**
Every inventory change creates a transaction:
```typescript
// Receiving goods
Product.stockQuantity += transaction.quantity

// Selling/Using items
Product.stockQuantity -= transaction.quantity

// Adjustment
Product.stockQuantity = transaction.newQuantity
```

### 3. **Expiry Management**
```
Product.expiryDate = When item expires

System checks daily:
  → If expiryDate < today:
    - Mark Product.status = EXPIRED
    - Create EXPIRED transaction
    - Remove from available stock
    - Generate compliance report
```

### 4. **Medical Compliance**
```
Product.gtin = Global Trade Item Number
Product.ndc = National Drug Code
Product.udi = Unique Device Identifier
Product.serialNumber = Serial number
Product.batchNumber = Batch/lot number

Used for:
  - FDA compliance tracking
  - Product recall management
  - Supply chain traceability
  - Barcode scanning
```

### 5. **Pricing & Costing**
```
Product.unitPrice = Current unit price

Used for:
  - Purchase order calculations
  - Inventory valuation
  - Cost analysis reports
  - Profitability tracking
```

### 6. **Categorization & Filtering**
```
Product.categoryId → Category
Product.brandId → Brand
Product.manufacturerId → Manufacturer

Enables:
  - Filtering products by category/brand
  - Reporting by category
  - Compliance tracking by manufacturer
  - Brand performance analysis
```

---

## 📈 Inventory Transaction Types Explained

### INBOUND
**When**: Stock is added to inventory
**Examples**:
- Receiving purchase order
- Sales return
- Found items (adjustment)
- Transfer from another location

**Effect**: `stockQuantity += quantity`

### OUTBOUND
**When**: Stock is removed from inventory
**Examples**:
- Sale to customer
- Internal usage
- Transfer to another location
- Damaged items removal

**Effect**: `stockQuantity -= quantity`

### ADJUSTMENT
**When**: Manual correction of stock count
**Examples**:
- Physical inventory count
- Found discrepancy
- Correction of error

**Effect**: `stockQuantity = newValue`

### TRANSFER
**When**: Moving stock between locations
**Examples**:
- Warehouse to clinic
- Main store to branch

**Effect**: Creates two transactions:
- OUTBOUND from source
- INBOUND to destination

### EXPIRED
**When**: Items past expiry date
**Examples**:
- Automatic detection
- Manual marking

**Effect**: `stockQuantity -= quantity`, `status = EXPIRED`

### DAMAGED
**When**: Items marked as damaged
**Examples**:
- Physical damage found
- Quality control rejection

**Effect**: `stockQuantity -= quantity`, removed from available stock

---

## 🛒 Order Management Workflow

### Purchase Order Lifecycle

```
1. CREATE (PENDING)
   ├─ User creates order
   ├─ Adds OrderItems (products + quantities)
   ├─ Selects supplier
   └─ Saves as draft

2. APPROVE (APPROVED)
   ├─ Manager reviews
   ├─ Approves order
   └─ Ready to send

3. SEND (ORDERED)
   ├─ Order sent to supplier
   ├─ Status: ORDERED
   └─ Awaiting shipment

4. SHIP (IN_TRANSIT)
   ├─ Supplier ships goods
   ├─ Status: IN_TRANSIT
   └─ Track shipment

5. RECEIVE (RECEIVED)
   ├─ Goods arrive
   ├─ Verify against order
   ├─ Create INBOUND transactions
   ├─ Update Product.stockQuantity
   └─ Status: RECEIVED

6. CANCEL (CANCELLED)
   └─ Order cancelled at any stage
```

### Order Processing Logic

```typescript
// When order status = RECEIVED
async function receiveOrder(orderId: string) {
  const order = await getOrder(orderId);
  
  for (const item of order.items) {
    // Create inventory transaction
    await createTransaction({
      productId: item.productId,
      type: 'INBOUND',
      quantity: item.quantity,
      reason: `Received from order ${order.orderNumber}`,
      referenceId: orderId,
    });
    
    // Update stock quantity
    await updateProduct(item.productId, {
      stockQuantity: {
        increment: item.quantity
      }
    });
    
    // Check for low stock alerts
    await checkStockLevels(item.productId);
  }
  
  // Update order status
  await updateOrder(orderId, { status: 'RECEIVED' });
  
  // Log audit
  await createAuditLog({
    action: 'UPDATE',
    resource: 'Order',
    resourceId: orderId,
    changes: { status: 'IN_TRANSIT → RECEIVED' }
  });
}
```

---

## 📊 Reporting & Analytics

### Inventory Reports

**1. Current Stock Levels**
```sql
SELECT 
  p.name,
  p.sku,
  p.stockQuantity,
  p.minStockLevel,
  p.maxStockLevel,
  CASE 
    WHEN p.stockQuantity < p.minStockLevel THEN 'LOW'
    WHEN p.stockQuantity > p.maxStockLevel THEN 'OVERSTOCK'
    ELSE 'OK'
  END as status
FROM products p
ORDER BY p.stockQuantity ASC;
```

**2. Stock Movement History**
```sql
SELECT 
  it.type,
  it.quantity,
  it.reason,
  it.createdAt,
  p.name as productName,
  u.email as performedBy
FROM inventory_transactions it
JOIN products p ON it.productId = p.id
JOIN users u ON it.performedById = u.id
WHERE it.productId = ?
ORDER BY it.createdAt DESC;
```

**3. Expired Items**
```sql
SELECT 
  p.name,
  p.sku,
  p.expiryDate,
  p.stockQuantity,
  DATEDIFF(p.expiryDate, NOW()) as daysUntilExpiry
FROM products p
WHERE p.expiryDate < NOW()
  AND p.status != 'EXPIRED'
ORDER BY p.expiryDate ASC;
```

**4. Inventory Valuation**
```sql
SELECT 
  p.category,
  COUNT(*) as itemCount,
  SUM(p.stockQuantity * p.unitPrice) as totalValue
FROM products p
GROUP BY p.category;
```

### Purchase Reports

**1. Purchase History by Supplier**
```sql
SELECT 
  s.name as supplier,
  COUNT(o.id) as orderCount,
  SUM(o.totalAmount) as totalSpent,
  AVG(o.totalAmount) as avgOrderValue
FROM orders o
JOIN suppliers s ON o.supplierId = s.id
WHERE o.status = 'RECEIVED'
GROUP BY s.id, s.name;
```

**2. Order Status Overview**
```sql
SELECT 
  status,
  COUNT(*) as count,
  SUM(totalAmount) as totalValue
FROM orders
GROUP BY status;
```

---

## 🔐 Security & Compliance

### Role-Based Access Control

**ADMIN:**
- Full system access
- User management
- System configuration
- All reports

**MANAGER:**
- Create/edit/delete products
- Create/approve orders
- View all reports
- Inventory adjustments

**STAFF:**
- Create/edit products (no delete)
- Create orders (no approval)
- View reports
- Inventory adjustments

**VIEWER:**
- View-only access
- Read reports
- No modifications

### Audit Trail

Every action is logged:
- Who: `userId`
- What: `action` (CREATE, UPDATE, DELETE)
- Resource: `resource` (Product, Order, etc.)
- When: `timestamp`
- Changes: `changes` (before/after for updates)
- Context: `ipAddress`, `userAgent`

**Compliance Benefits:**
- FDA audit requirements
- Internal compliance
- Security monitoring
- Change history

---

## 🚀 Next Steps & Roadmap

### Phase 1: Core Inventory (Current)
- ✅ Product/Item management
- ✅ Basic stock tracking
- ⏳ Inventory adjustments
- ⏳ Low stock alerts

### Phase 2: Procurement
- ⏳ Purchase orders
- ⏳ Supplier management
- ⏳ Order receiving
- ⏳ Bill management

### Phase 3: Advanced Features
- ⏳ Multi-location inventory
- ⏳ Sales module
- ⏳ Advanced reporting
- ⏳ Barcode integration
- ⏳ Mobile app

---

## 📝 Summary

**The Product/Item data you're collecting is the foundation of the entire inventory system:**

1. **Stock Management**: `stockQuantity`, `minStockLevel`, `maxStockLevel` control inventory levels
2. **Transaction Tracking**: Every inventory change references a Product
3. **Compliance**: Medical identifiers (GTIN, NDC, UDI) ensure regulatory compliance
4. **Procurement**: Products drive purchase orders and receiving
5. **Reporting**: Product data enables all inventory analytics
6. **Lifecycle**: Expiry dates and batch numbers track product lifecycle

**The system is designed to:**
- Track every item from purchase to usage
- Maintain accurate stock levels in real-time
- Provide alerts for low stock and expirations
- Generate comprehensive audit trails
- Support medical compliance requirements
- Enable data-driven inventory decisions

Every field you collect serves a purpose in the inventory management workflow!




