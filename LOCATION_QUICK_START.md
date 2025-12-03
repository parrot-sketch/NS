# 🚀 Location Quick Start Guide

## ⚠️ Important: Workflow Order

The correct workflow order is:

```
1. Create Products/Items ✅ (First!)
2. Create Locations ✅ (Second!)
3. Receive Inventory → Links Products to Locations
```

**You need products first** before you can receive inventory into locations!

---

## What You Just Did ✅

You created a **Location** - a physical or logical place where inventory is stored (e.g., "Main Warehouse", "Downtown Pharmacy").

**But remember**: You also need **Products/Items** before you can receive inventory!

---

## 🔗 How It Connects to Inventory

### **The Connection Model: InventoryLocation**

Think of it like this:

```
┌──────────┐         ┌──────────────────┐         ┌──────────┐
│ Product  │────────▶│ InventoryLocation │────────▶│ Location │
│ "Aspirin"│         │  (The Bridge)    │         │ "Warehouse"│
└──────────┘         └──────────────────┘         └──────────┘
                          │
                          ├─ quantity: 100
                          ├─ availableQuantity: 95
                          └─ reservedQuantity: 5
```

**Key Point**: One product can have stock at multiple locations!

**Example:**
- Aspirin at "Main Warehouse": 100 units
- Aspirin at "Pharmacy A": 50 units
- Aspirin at "Clinic B": 25 units
- **Total Aspirin**: 175 units (across all locations)

---

## 📋 Complete Workflow: Step-by-Step

### **Step 1: Create Products/Items** ✅ (Do this first!)
- Go to Items → Create Item
- Define product details (name, SKU, category, etc.)
- Set min/max stock levels
- **Products exist but have no stock yet**

### **Step 2: Create Locations** ✅ (You did this!)
- Location exists and is ready to use
- No inventory yet (quantity = 0 for all products)

**Note**: While locations are shown first in onboarding (because the system is location-aware), you should create products before receiving inventory!

### **Step 3: Receive Inventory** (Next Action)

**To add stock to your location:**

**Prerequisites:**
- ✅ Products/Items created
- ✅ Location created
- ✅ Purchase Order created (optional, but recommended)

**Steps:**
1. **Go to**: Purchases → Purchase Receives
2. **Create a Purchase Receive**:
   - Select a Purchase Order (or create one first)
   - **Select your location** in the "Location" field
   - Add items (must be products you've already created)
   - Specify quantities
   - Submit

**What happens automatically:**
```
Receive 100 units of "Product A" into "Your Location"
  ↓
System creates: InventoryLocation(product=Product A, location=Your Location, quantity=100)
  ↓
Stock is now tracked at this location!
```

**Important**: The product must exist first! You can't receive a product that doesn't exist in the system.

### **Step 4: View Stock at Location**

**Currently available:**
- Dashboard shows aggregated stock (all locations combined)
- Inventory transactions show location-specific movements

**Coming soon:**
- Location details page will show inventory at that location
- Product details will show stock breakdown by location

### **Step 5: Use Location in Operations**

Once you have stock, the location is used in:

1. **Inventory Adjustments**
   - Adjust stock at this specific location
   - System updates `InventoryLocation` for this product+location

2. **Dispatches**
   - Dispatch items FROM this location
   - System decrements `InventoryLocation` for this product+location

3. **Bills & Invoices**
   - Tag bills/invoices with this location (for reporting)
   - Track expenses by location

---

## 🎯 Quick Example: Complete Flow

### **Scenario: Setting Up "Main Warehouse"**

1. ✅ **Create Products** (First!):
   - Create "Aspirin" product
   - Create "Bandages" product
   - Create "Syringes" product

2. ✅ **Created Location**: "Main Warehouse" (you did this!)

3. **Receive Initial Stock**:
   ```
   Purchase Receive:
   - Location: "Main Warehouse"
   - Items:
     * Aspirin: 100 units
     * Bandages: 50 units
     * Syringes: 200 units
   ```

3. **Result**:
   ```
   InventoryLocation records created:
   - (Aspirin, Main Warehouse) → quantity: 100
   - (Bandages, Main Warehouse) → quantity: 50
   - (Syringes, Main Warehouse) → quantity: 200
   ```

4. **Now you can**:
   - Adjust stock at "Main Warehouse"
   - Dispatch from "Main Warehouse"
   - See stock levels for "Main Warehouse"
   - Track all operations at this location

---

## 🔍 How to See Inventory at Your Location

### **Option 1: Database Query** (For now)
```sql
SELECT 
  p.name,
  p.sku,
  il.quantity,
  il.available_quantity
FROM inventory_locations il
JOIN products p ON il.product_id = p.id
WHERE il.location_id = 'your-location-id'
ORDER BY p.name;
```

### **Option 2: Dashboard** (Aggregated)
- Shows total inventory value (all locations)
- Shows low stock items (across all locations)

### **Option 3: Location Details Page** (Coming Soon)
- Will show inventory breakdown for that location
- Will show recent transactions at that location

---

## 💡 Key Concepts

### **1. Stock is Location-Specific**
- Each product+location combination has its own quantity
- Stock is NOT global - it's tracked per location

### **2. Operations Specify Location**
- Every receive, adjustment, dispatch requires a location
- System automatically updates the correct `InventoryLocation`

### **3. No Manual Linking Needed**
- When you receive goods → specify location → system creates `InventoryLocation` automatically
- When you adjust stock → specify location → system updates `InventoryLocation` automatically
- When you dispatch → specify source location → system decrements `InventoryLocation` automatically

### **4. Location Configuration** (Optional)
- Each location can have custom rules:
  - Allow negative stock?
  - Require approvals?
  - Which product types allowed?
- Rules are validated during operations

---

## 🎬 Next Steps

### **Immediate:**
1. ✅ Location created
2. **Create Products/Items** (if not done yet) - Go to Items → Create Item
3. **Create Purchase Order** (optional but recommended) - Go to Purchases → Orders
4. **Receive inventory** into this location (Purchase Receives)
5. **View stock** at this location (via dashboard or queries)

### **Ongoing:**
- Use this location in all inventory operations
- Track expenses, bills, invoices by this location
- Generate location-specific reports

---

## 📊 Visual Summary

```
1. Create Products/Items
      ↓
2. Create Locations
      ↓
3. Create Purchase Orders (optional)
      ↓
4. Receive Goods → Specify Location
      ↓
5. InventoryLocation Created/Updated
      ↓
6. Stock Tracked at Location
      ↓
7. Use in Operations:
  - Adjustments (update stock)
  - Dispatches (decrease stock)
  - Reports (filter by location)
```

---

## ❓ Common Questions

**Q: Do I need to create products before locations?**  
A: **Yes!** Products must exist first. You can't receive inventory for products that don't exist.

**Q: What's the correct workflow order?**  
A: 1) Create Products → 2) Create Locations → 3) Receive Inventory → 4) Use in Operations

**Q: Do I need to manually link products to locations?**  
A: No! The system does it automatically when you receive goods.

**Q: Can a product be at multiple locations?**  
A: Yes! Each location has its own stock level for each product.

**Q: How do I see what's in stock at a location?**  
A: Currently via database queries. UI enhancements coming soon.

**Q: What if I don't specify a location?**  
A: Most operations require a location. You can set a default location as fallback.

**Q: Can I transfer stock between locations?**  
A: Stock transfer feature is planned but not yet implemented.

---

## 🎉 Summary

**You've created a location - great!** 

**Important Reminder**: 
- ✅ Location created
- ⚠️ **Make sure you have products/items created** before receiving inventory
- Then: Start receiving inventory into your location

**When you receive inventory**, the system will automatically:
- Track stock at that location
- Create inventory transactions
- Apply location configuration rules
- Enable location-based operations

**The connection happens automatically** - no manual setup needed! 🚀

---

## 📝 Correct Workflow Order

```
1. Create Products/Items ✅ (First!)
   ↓
2. Create Locations ✅ (Second!)
   ↓
3. Receive Inventory → Links Products to Locations
   ↓
4. Use in Operations (Adjustments, Dispatches, etc.)
```

**You cannot receive inventory for products that don't exist!**

