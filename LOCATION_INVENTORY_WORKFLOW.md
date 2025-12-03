# 📍 Location & Inventory Integration Guide

## Overview

Locations are the foundation of multi-location inventory management. Every inventory operation (receiving, adjusting, dispatching) is now **location-aware**, meaning stock is tracked per location, not globally.

## ⚠️ Important: Workflow Order

**The correct setup order is:**

1. **Create Products/Items** (First!)
2. **Create Locations** (Second!)
3. **Receive Inventory** → This links products to locations
4. **Use in Operations** → Adjustments, dispatches, etc.

**You cannot receive inventory for products that don't exist!**

---

## 🏗️ Core Architecture

### 1. **Location Model**
A physical or logical place where inventory is stored:
- **Types**: Warehouse, Pharmacy, Clinic, Storage Room, Laboratory, Operating Room, Emergency Room
- **Properties**: Name, Code, Address, Contact Info, Active Status
- **Configuration**: Each location can have custom rules (negative stock allowed, approvals required, etc.)

### 2. **InventoryLocation Model** (The Bridge)
This is the **key connection** between Products and Locations:

```
Product + Location = InventoryLocation
```

**What it tracks:**
- `quantity`: Total stock for this product at this location
- `reservedQuantity`: Stock reserved for pending orders
- `availableQuantity`: Stock available for new orders (quantity - reserved)
- `unitPrice`: Location-specific pricing (optional)
- `minStockLevel`: Location-specific reorder point (optional)
- `maxStockLevel`: Location-specific max capacity (optional)

**Key Point**: One product can exist in multiple locations with different quantities!

---

## 🔄 How Locations Connect to Inventory Workflows

### **1. Purchase Receive** (Stock In)

**What happens:**
1. You receive goods from a supplier
2. You specify **which location** to receive them into
3. System creates/updates `InventoryLocation` for that product+location
4. Creates an `INBOUND` transaction

**Example:**
```
Receive 100 units of "Aspirin" into "Main Warehouse"
→ Creates/Updates: InventoryLocation(product=Aspirin, location=Main Warehouse, quantity=100)
→ Transaction: INBOUND, 100 units, reason="Purchase Receive"
```

**Location Configuration Applied:**
- Validates if location allows this product type
- Checks if negative stock is allowed (if receiving into negative)
- Applies approval rules if configured

---

### **2. Inventory Adjustments** (Stock Corrections)

**What happens:**
1. You adjust stock (count, damage, expiry, etc.)
2. You specify **which location** to adjust
3. System updates `InventoryLocation` for that product+location
4. Creates `INBOUND` or `OUTBOUND` transaction based on change

**Example:**
```
Adjust "Aspirin" at "Main Warehouse" from 100 to 95 (found 5 damaged)
→ Updates: InventoryLocation(product=Aspirin, location=Main Warehouse, quantity=95)
→ Transaction: OUTBOUND, 5 units, reason="Inventory adjustment - damaged"
```

**Location Configuration Applied:**
- Validates if location allows adjustments
- Checks approval requirements
- Applies negative stock rules

---

### **3. Dispatch** (Stock Out)

**What happens:**
1. You dispatch items to fulfill a sales order
2. You specify **source location** (where items are coming from)
3. System decrements `InventoryLocation` for that product+location
4. Creates an `OUTBOUND` transaction

**Example:**
```
Dispatch 50 units of "Aspirin" from "Main Warehouse" to fulfill Sales Order #123
→ Updates: InventoryLocation(product=Aspirin, location=Main Warehouse, quantity=50) [was 100, now 50]
→ Transaction: OUTBOUND, 50 units, reason="Dispatch"
```

**Location Configuration Applied:**
- Validates stock availability at source location
- Checks if location allows outbound operations
- Applies approval rules

---

### **4. Sales Orders** (Future: Location Fulfillment)

**What happens:**
1. Customer places an order
2. System checks stock across **all locations**
3. Fulfills from location with available stock
4. Creates dispatch from that location

**Current Status**: Sales orders are created but location fulfillment is not yet fully implemented.

---

## 📊 Viewing Inventory by Location

### **Current Stock Levels**

Stock is tracked in the `inventory_locations` table:
- Each row = one product at one location
- Query: `SELECT * FROM inventory_locations WHERE location_id = 'your-location-id'`

### **Dashboard Integration**

The dashboard shows:
- **Total Inventory Value**: Sum of all `inventory_locations.quantity * unit_price` across all locations
- **Low Stock Items**: Products where `SUM(inventory_locations.quantity) <= min_stock_level`

### **Product View** (Future Enhancement)

Products should show:
- Stock breakdown by location
- Total stock across all locations
- Location-specific pricing

---

## 🚀 What Happens After Creating a Location

### **Step 1: Products/Items Created** ✅ (Do this first!)
- Create products/items in the Items module
- Define product details (name, SKU, category, pricing, etc.)
- Products exist but have no stock yet

### **Step 2: Location Created** ✅
You've created a location (e.g., "Main Warehouse")

### **Step 3: Location is Ready** ✅
The location is now available for:
- Purchase receives
- Inventory adjustments
- Dispatches
- Bills and invoices (for reporting)

### **Step 4: Receive Inventory** (Next Step)
To add stock to this location:

**Prerequisites:**
- ✅ Products/Items must exist first
- ✅ Location created
- ✅ Purchase Order created (optional but recommended)

1. **Create Products/Items** (if not done yet)
   - Go to Items → Create Item
   - Define product details
   
2. **Create a Purchase Order** (optional but recommended)
   - Go to Purchases → Orders
   - Create order with the products you want to receive
   
3. **Receive Goods**:
   - Go to Purchase Receives
   - Select the purchase order
   - **Select your location** in the "Location" field
   - Add items (must be existing products) and quantities
   - Submit

**Result**: 
- `InventoryLocation` records are created for each product+location combination
- Stock is now tracked at that location
- Products are linked to locations automatically

### **Step 5: View Stock at Location**

Currently, you can:
- Check `inventory_locations` table directly
- View in dashboard (aggregated)
- See in inventory transactions (filter by locationId)

**Future**: Product detail page will show location-wise breakdown

---

## 🔍 How to Check Inventory at a Location

### **Option 1: Database Query**
```sql
SELECT 
  p.name as product_name,
  p.sku,
  il.quantity,
  il.available_quantity,
  l.name as location_name
FROM inventory_locations il
JOIN products p ON il.product_id = p.id
JOIN locations l ON il.location_id = l.id
WHERE il.location_id = 'your-location-id'
ORDER BY p.name;
```

### **Option 2: API Endpoint** (Future)
```
GET /api/inventory/locations?locationId=your-location-id
```

### **Option 3: Product Detail** (Future)
View product details → See "Stock by Location" section

---

## 📋 Complete Workflow Example

### **Scenario: Setting Up a New Pharmacy Location**

1. **Create Products/Items** ✅ (First!)
   - Create "Aspirin" product
   - Create "Bandages" product
   - Create "Syringes" product
   - Define product details, pricing, etc.

2. **Create Location** ✅
   - Name: "Downtown Pharmacy"
   - Type: PHARMACY
   - Code: "PHARM-001"
   - Address, contact info, etc.

3. **Configure Location** (Optional)
   - Set up location configuration rules
   - Define min/max stock levels
   - Set approval requirements

4. **Receive Initial Stock**
   - Create Purchase Order for pharmacy items (optional)
   - Receive goods → Select "Downtown Pharmacy" as location
   - Add products (must exist first!) and quantities
   - System creates InventoryLocation records

4. **Track Stock**
   - View stock levels at "Downtown Pharmacy"
   - Make adjustments as needed
   - Dispatch from this location when fulfilling orders

5. **Reporting**
   - Bills and invoices can be tagged with this location
   - Reports show location-specific data

---

## 🎯 Key Concepts

### **1. Stock is Location-Specific**
- Product "Aspirin" can have:
  - 100 units at "Main Warehouse"
  - 50 units at "Downtown Pharmacy"
  - 25 units at "Clinic A"
- **Total stock** = Sum across all locations

### **2. Operations are Location-Aware**
- Every receive, adjustment, dispatch specifies a location
- Stock is updated at that specific location
- Transactions record which location was involved

### **3. Location Configuration Rules**
- Each location can have different rules:
  - Allow negative stock?
  - Require approvals?
  - Which product types allowed?
- Rules are validated during operations

### **4. Default Location**
- One location can be marked as "default"
- Used as fallback when location not specified
- Helpful for single-location setups

---

## 🔗 Integration Points

### **Currently Integrated:**
- ✅ Purchase Receive (requires locationId)
- ✅ Inventory Adjustments (requires locationId per item)
- ✅ Dispatch (requires sourceLocationId)
- ✅ Bills (locationId for reporting)
- ✅ Invoices (locationId for reporting)
- ✅ Expenses (locationId for tracking)
- ✅ Dashboard (aggregates across locations)

### **Partially Integrated:**
- ⚠️ Sales Orders (location tracking added, fulfillment logic pending)
- ⚠️ Product Service (needs location-wise stock queries)

### **Not Yet Integrated:**
- ❌ Stock Transfer (between locations)
- ❌ Product UI (location-wise stock display)
- ❌ Location-specific reporting
- ❌ Multi-location reorder points

---

## 🛠️ Next Steps After Creating a Location

### **Immediate Actions:**
1. **Set as Default** (if this is your main location)
   - Edit location → Check "Is Default"

2. **Receive Initial Stock**
   - Go to Purchase Receives
   - Create receive → Select your location
   - Add products and quantities

3. **Configure Location** (Optional but Recommended)
   - Set up location configuration
   - Define operational rules
   - Set location-specific min/max levels

### **Ongoing Operations:**
- **Receive goods** into this location
- **Adjust stock** at this location
- **Dispatch from** this location
- **Track expenses** for this location
- **Generate reports** by this location

---

## 📝 Summary

**Locations are the foundation** of multi-location inventory. They:
- Track where inventory physically exists
- Enable location-specific operations
- Support location-based reporting
- Allow location-specific configurations

**After creating a location:**
1. It's immediately available for use
2. Start receiving inventory into it
3. Stock is tracked per location automatically
4. All operations become location-aware

**The connection happens automatically** when you:
- Receive goods → Specify location → `InventoryLocation` created
- Adjust stock → Specify location → `InventoryLocation` updated
- Dispatch items → Specify source location → `InventoryLocation` decremented

No manual linking needed - the system handles it automatically! 🎉

