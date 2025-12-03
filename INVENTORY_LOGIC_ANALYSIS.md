# 📊 Inventory Logic & Data Flow Analysis

## 🔍 Critical Finding: Products Are NOT Automatically Linked to Locations

### **Current Behavior:**

When you create a product:
1. ✅ Product is created in `products` table
2. ❌ **NO** `InventoryLocation` record is created
3. ❌ Product has **zero stock** at all locations
4. ❌ Product exists but is **not linked to any location**

### **When Products Get Linked to Locations:**

Products are only linked to locations when inventory operations occur:

1. **Purchase Receive** → Creates `InventoryLocation` record
2. **Inventory Adjustment** → Creates/Updates `InventoryLocation` record
3. **Stock Transfer** (future feature) → Creates/Updates `InventoryLocation` records

**Key Point**: Creating a product does NOT create inventory. You must receive goods first!

---

## 📋 Inventory Data Flow & Significance

### **1. Product Creation**

**What Happens:**
```
Create Product:
- Name: "Aspirin 100mg"
- SKU: "MED-001" (auto-generated)
- Category: MEDICATION
- Unit Price: $10.00
- Min Stock Level: 50
```

**Data Stored:**
- `products` table: Product definition
- `stockQuantity`: 0 (legacy field, not used in multi-location)
- **NO** `InventoryLocation` records created

**Significance:**
- Product exists but has **no stock anywhere**
- Cannot be sold/dispatched until stock is received
- Product is just a "catalog item" at this point

---

### **2. Purchase Receive (Stock In)**

**What Happens:**
```
Receive Goods:
- Product: "Aspirin 100mg"
- Location: "Main Warehouse"
- Quantity: 100 units
```

**Data Stored:**
- `InventoryLocation` record created:
  - `productId`: "Aspirin ID"
  - `locationId`: "Main Warehouse ID"
  - `quantity`: 100
  - `availableQuantity`: 100
  - `reservedQuantity`: 0

- `InventoryTransaction` record created:
  - `type`: INBOUND
  - `quantity`: 100
  - `locationId`: "Main Warehouse ID"
  - `reason`: "Purchase Receive"

**Significance:**
- **NOW** product is linked to location
- Stock is tracked at that specific location
- Product can be sold/dispatched from that location
- Inventory value is calculated from this

---

### **3. Inventory Adjustment**

**What Happens:**
```
Adjust Stock:
- Product: "Aspirin 100mg"
- Location: "Main Warehouse"
- Quantity Before: 100
- Quantity After: 95 (found 5 damaged)
```

**Data Stored:**
- `InventoryLocation` record updated:
  - `quantity`: 95 (was 100)
  - `availableQuantity`: 95

- `InventoryTransaction` record created:
  - `type`: OUTBOUND
  - `quantity`: 5
  - `locationId`: "Main Warehouse ID"
  - `reason`: "Inventory adjustment - damaged"

**Significance:**
- Stock is corrected at specific location
- Audit trail is maintained
- Inventory value is recalculated

---

### **4. Dispatch (Stock Out)**

**What Happens:**
```
Dispatch Goods:
- Product: "Aspirin 100mg"
- Source Location: "Main Warehouse"
- Quantity: 50 units
```

**Data Stored:**
- `InventoryLocation` record updated:
  - `quantity`: 45 (was 95)
  - `availableQuantity`: 45

- `InventoryTransaction` record created:
  - `type`: OUTBOUND
  - `quantity`: 50
  - `locationId`: "Main Warehouse ID"
  - `reason`: "Dispatch"

**Significance:**
- Stock is decremented at source location
- Product is removed from that location
- Can be received at destination location (future: stock transfer)

---

## 🏗️ Data Model Relationships

### **Product → InventoryLocation → Location**

```
Product (Catalog Item)
  ├─ Has many InventoryLocation records
  │   ├─ InventoryLocation #1 (Product + Location A)
  │   │   └─ quantity: 100
  │   ├─ InventoryLocation #2 (Product + Location B)
  │   │   └─ quantity: 50
  │   └─ InventoryLocation #3 (Product + Location C)
  │       └─ quantity: 25
  │
  └─ Total Stock = 100 + 50 + 25 = 175 units
```

**Key Points:**
- One product can exist at multiple locations
- Each location has its own stock level
- Total stock = sum across all locations
- Product exists independently of locations

---

## 📊 Dashboard Analysis: Missing Location Filtering

### **Current Dashboard Behavior:**

The dashboard aggregates data across **ALL locations** with **NO filtering**:

```typescript
// Current Dashboard Query (NO location filter)
SELECT COALESCE(SUM(il.quantity * p.unit_price), 0) as total
FROM inventory_locations il
INNER JOIN products p ON il.product_id = p.id
WHERE p.status = 'ACTIVE' AND il.quantity > 0
// ❌ NO WHERE il.location_id = ?
```

**What This Means:**
- Shows total inventory value across ALL locations
- Shows low stock items across ALL locations
- Shows sales/purchases across ALL locations
- **Cannot** filter by specific location
- **Cannot** see location-specific metrics

### **Critical Missing Features:**

1. **Location Filter Dropdown**
   - Admin should be able to select a location
   - Dashboard should show data for that location only

2. **Location-Specific KPIs**
   - Inventory value per location
   - Low stock items per location
   - Sales/purchases per location
   - Recent activities per location

3. **Multi-Location Comparison**
   - Compare metrics across locations
   - See which locations need attention

4. **Location-Based Permissions**
   - Users might only see their location's data
   - Admins see all locations

---

## 🎯 Significance of Collected Data

### **1. Product Data**

**Fields Collected:**
- `name`, `sku`, `description`
- `category`, `unit`, `unitPrice`
- `minStockLevel`, `maxStockLevel`
- `gtin`, `ndc`, `udi` (medical identifiers)
- `expiryDate`, `batchNumber`

**How It's Used:**
- **Catalog Management**: Product definitions
- **Search & Filter**: Find products by name/SKU/category
- **Pricing**: Base price for sales
- **Reorder Points**: Alert when stock is low
- **Compliance**: Medical identifiers for tracking

**Limitation:**
- Product-level `minStockLevel` is global
- Should be location-specific (via `InventoryLocation.minStockLevel`)

---

### **2. InventoryLocation Data**

**Fields Collected:**
- `productId`, `locationId`
- `quantity`, `reservedQuantity`, `availableQuantity`
- `unitPrice` (location-specific pricing)
- `minStockLevel`, `maxStockLevel` (location-specific)

**How It's Used:**
- **Stock Tracking**: Actual stock at each location
- **Availability**: What can be sold/dispatched
- **Location-Specific Pricing**: Different prices per location
- **Location-Specific Reorder Points**: Different thresholds per location
- **Inventory Value**: Calculate total value per location

**Critical:**
- This is the **bridge** between products and locations
- Created only when stock operations occur
- Not created automatically when product is created

---

### **3. InventoryTransaction Data**

**Fields Collected:**
- `productId`, `locationId`
- `type` (INBOUND, OUTBOUND, ADJUSTMENT, TRANSFER)
- `quantity`, `reason`
- `referenceId` (Order ID, Adjustment ID, etc.)
- `performedById` (who did it)

**How It's Used:**
- **Audit Trail**: Track all inventory movements
- **History**: See what happened to stock
- **Reporting**: Generate inventory reports
- **Compliance**: Medical inventory tracking requirements
- **Debugging**: Troubleshoot stock discrepancies

**Significance:**
- Complete history of all stock movements
- Links to source documents (orders, adjustments)
- Tracks who performed each operation

---

## 🚨 Critical Issues Identified

### **Issue 1: Products Not Linked to Locations on Creation**

**Problem:**
- User creates product → expects it to be available
- Product has no stock → cannot be used
- Confusing UX

**Solution:**
- Option A: Keep current behavior (product is catalog item, stock added via receive)
- Option B: Auto-create `InventoryLocation` with 0 quantity at default location
- **Recommendation**: Option A (current) is correct, but needs better UX messaging

---

### **Issue 2: Dashboard Has No Location Filtering**

**Problem:**
- Dashboard shows aggregated data across all locations
- Admin cannot see location-specific metrics
- Critical for multi-location management

**Solution:**
- Add `locationId` query parameter to dashboard endpoint
- Filter all queries by location when provided
- Add location dropdown in frontend
- Show "All Locations" vs specific location toggle

---

### **Issue 3: Product-Level vs Location-Level Settings**

**Problem:**
- `Product.minStockLevel` is global
- `InventoryLocation.minStockLevel` is location-specific
- Which one is used?

**Current Behavior:**
- Dashboard uses `Product.minStockLevel` (global)
- Should use `InventoryLocation.minStockLevel` (location-specific)

**Solution:**
- Use location-specific min/max levels when available
- Fall back to product-level if not set
- Allow setting per location

---

## 📈 Recommended Enhancements

### **1. Dashboard Location Filtering**

```typescript
// Backend: Add locationId parameter
@Get()
async getDashboard(@Query('locationId') locationId?: string): Promise<DashboardResponseDto> {
  return this.dashboardService.getDashboardData(locationId);
}

// Service: Filter by location
async getDashboardData(locationId?: string): Promise<DashboardResponseDto> {
  const locationFilter = locationId ? { locationId } : {};
  
  // Filter inventory queries
  const inventoryValue = await this.prisma.$queryRaw`
    SELECT COALESCE(SUM(il.quantity * p.unit_price), 0) as total
    FROM inventory_locations il
    INNER JOIN products p ON il.product_id = p.id
    WHERE p.status = 'ACTIVE' 
      AND il.quantity > 0
      ${locationId ? Prisma.sql`AND il.location_id = ${locationId}` : Prisma.empty}
  `;
  
  // ... filter all other queries
}
```

### **2. Product Creation UX Improvement**

```typescript
// Frontend: Show clear message
"Product created successfully! 
To add stock, go to Purchase Receives and receive goods into a location."
```

### **3. Location-Specific Stock Display**

```typescript
// Product Detail Page: Show stock by location
Product: Aspirin 100mg
Stock by Location:
- Main Warehouse: 100 units
- Pharmacy A: 50 units
- Clinic B: 25 units
Total: 175 units
```

---

## 🎯 Summary

### **Inventory Logic:**
1. **Product Creation** → Creates catalog item (no stock)
2. **Purchase Receive** → Links product to location, adds stock
3. **Inventory Adjustment** → Updates stock at location
4. **Dispatch** → Removes stock from location

### **Data Significance:**
- **Product**: Catalog definition
- **InventoryLocation**: Actual stock per location
- **InventoryTransaction**: Audit trail of movements

### **Critical Missing Features:**
1. ❌ Dashboard location filtering
2. ❌ Location-specific metrics
3. ❌ Clear UX messaging about product-location relationship

### **Next Steps:**
1. Add location filtering to dashboard
2. Improve UX messaging about product creation
3. Add location-specific stock display in product details







