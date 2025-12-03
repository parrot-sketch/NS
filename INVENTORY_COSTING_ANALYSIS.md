# Inventory Costing Methods Analysis
## Enterprise-Grade Stock Valuation Assessment

### Executive Summary
This document examines the current inventory costing implementation and identifies critical gaps in supporting enterprise-grade inventory costing methods for effective stock valuation.

---

## 1. Current State Analysis

### 1.1 Cost Fields in Schema

#### Product Model
- ✅ `unitPrice` (Decimal) - **Selling price**, not cost
- ❌ No cost field
- ❌ No costing method configuration

#### OrderItem Model (Purchase Orders)
- ✅ `unitPrice` (Decimal) - Purchase price from supplier
- ✅ `totalPrice` (Decimal) - Calculated total

#### PurchaseReceiveItem Model
- ✅ `unitPrice` (Decimal) - Cost at time of receive
- ❌ **Not stored in InventoryLot** - Cost is lost after receive

#### InventoryLocation Model
- ✅ `unitPrice` (Decimal, optional) - Location-specific **selling price**
- ❌ No cost field
- ❌ No average cost tracking

#### InventoryLot Model
- ❌ **NO COST FIELD** - Critical gap!
- ✅ `quantity` - Quantity tracking
- ✅ `receivedDate` - When received
- ✅ `receiveId` - Link to purchase receive
- ❌ No cost per unit stored

### 1.2 Current Cost Flow

```
Purchase Order → OrderItem.unitPrice (purchase price)
    ↓
Purchase Receive → PurchaseReceiveItem.unitPrice (cost at receive)
    ↓
InventoryLot → ❌ COST IS LOST HERE
    ↓
Dispatch/Sales → ❌ NO COGS CALCULATION
```

**Critical Issue**: Cost information is captured in `PurchaseReceiveItem` but is NOT propagated to `InventoryLot`, making it impossible to:
- Track cost per lot
- Calculate COGS on sales
- Perform inventory valuation
- Support costing methods (FIFO, LIFO, Weighted Average)

---

## 2. Enterprise Costing Methods Requirements

### 2.1 Standard Costing Methods

#### FIFO (First In, First Out)
- **Principle**: Oldest inventory is sold first
- **Requires**: Cost per lot, chronological lot tracking
- **Use Case**: Perishable goods, medical supplies
- **Current Support**: ❌ Not supported

#### LIFO (Last In, First Out)
- **Principle**: Newest inventory is sold first
- **Requires**: Cost per lot, reverse chronological tracking
- **Use Case**: Tax optimization (US), non-perishable goods
- **Current Support**: ❌ Not supported

#### Weighted Average Cost (WAC)
- **Principle**: Average cost of all inventory
- **Requires**: Total cost, total quantity, recalculate on each receive
- **Use Case**: Homogeneous products, simplified accounting
- **Current Support**: ❌ Not supported

#### Specific Identification
- **Principle**: Track exact cost of specific items
- **Requires**: Serial number tracking, individual cost per item
- **Use Case**: High-value items, medical devices
- **Current Support**: ⚠️ Partial (serial numbers tracked, but no cost per serial)

#### Standard Cost
- **Principle**: Predetermined cost, variance tracking
- **Requires**: Standard cost per product, variance accounts
- **Use Case**: Manufacturing, budget control
- **Current Support**: ❌ Not supported

### 2.2 Costing Method Configuration

**Required Fields:**
- `Product.costingMethod` (enum: FIFO, LIFO, WEIGHTED_AVERAGE, SPECIFIC_IDENTIFICATION, STANDARD_COST)
- `Product.standardCost` (Decimal, optional) - For standard costing
- `Location.costingMethod` (enum, optional) - Location-level override

---

## 3. Critical Gaps Identified

### 3.1 Data Model Gaps

1. **InventoryLot Missing Cost Field**
   ```prisma
   // CURRENT (Missing cost)
   model InventoryLot {
     unitCost Decimal? @map("unit_cost") @db.Decimal(10, 4) // ❌ MISSING
   }
   ```

2. **No Costing Method Configuration**
   ```prisma
   // MISSING
   model Product {
     costingMethod CostingMethod @default(WEIGHTED_AVERAGE) // ❌ MISSING
     standardCost  Decimal? @map("standard_cost") // ❌ MISSING
   }
   ```

3. **No Average Cost Tracking**
   ```prisma
   // MISSING
   model InventoryLocation {
     averageCost Decimal? @map("average_cost") @db.Decimal(10, 4) // ❌ MISSING
     totalCost   Decimal? @map("total_cost") @db.Decimal(10, 2) // ❌ MISSING
   }
   ```

4. **No COGS Tracking**
   ```prisma
   // MISSING
   model DispatchItem {
     unitCost Decimal? @map("unit_cost") @db.Decimal(10, 4) // ❌ MISSING
     totalCost Decimal? @map("total_cost") @db.Decimal(10, 2) // ❌ MISSING
   }
   ```

### 3.2 Business Logic Gaps

1. **Cost Propagation**
   - ❌ Cost from `PurchaseReceiveItem` not copied to `InventoryLot`
   - ❌ No cost calculation on receive

2. **COGS Calculation**
   - ❌ No COGS calculation on dispatch/sales
   - ❌ No cost allocation based on costing method

3. **Inventory Valuation**
   - ❌ No total inventory value calculation
   - ❌ No location-level valuation
   - ❌ No product-level valuation

4. **Cost History**
   - ❌ No cost history tracking
   - ❌ No cost change tracking

---

## 4. Required Enhancements

### 4.1 Schema Changes

```prisma
enum CostingMethod {
  FIFO
  LIFO
  WEIGHTED_AVERAGE
  SPECIFIC_IDENTIFICATION
  STANDARD_COST
}

model Product {
  // ... existing fields
  costingMethod CostingMethod @default(WEIGHTED_AVERAGE) @map("costing_method")
  standardCost  Decimal? @map("standard_cost") @db.Decimal(10, 4)
}

model InventoryLocation {
  // ... existing fields
  averageCost Decimal? @map("average_cost") @db.Decimal(10, 4)
  totalCost   Decimal? @map("total_cost") @db.Decimal(10, 2)
  lastCostUpdate DateTime? @map("last_cost_update")
}

model InventoryLot {
  // ... existing fields
  unitCost Decimal @map("unit_cost") @db.Decimal(10, 4) // REQUIRED
  totalCost Decimal @map("total_cost") @db.Decimal(10, 2) // Calculated: quantity * unitCost
}

model DispatchItem {
  // ... existing fields
  unitCost Decimal? @map("unit_cost") @db.Decimal(10, 4) // COGS per unit
  totalCost Decimal? @map("total_cost") @db.Decimal(10, 2) // Total COGS
  costingMethodUsed CostingMethod? @map("costing_method_used") // Which method was used
}

model InventoryTransaction {
  // ... existing fields
  unitCost Decimal? @map("unit_cost") @db.Decimal(10, 4)
  totalCost Decimal? @map("total_cost") @db.Decimal(10, 2)
}
```

### 4.2 Service Layer Enhancements

#### Purchase Receive Service
- ✅ Capture cost from `PurchaseReceiveItem.unitPrice`
- ✅ Store cost in `InventoryLot.unitCost`
- ✅ Update `InventoryLocation.averageCost` (for WAC)
- ✅ Update `InventoryLocation.totalCost`

#### Dispatch Service
- ✅ Calculate COGS based on costing method
- ✅ Store COGS in `DispatchItem`
- ✅ Update lot costs (for FIFO/LIFO)
- ✅ Create cost transaction

#### Inventory Valuation Service (NEW)
- ✅ Calculate total inventory value
- ✅ Calculate by location
- ✅ Calculate by product
- ✅ Support different costing methods
- ✅ Generate valuation reports

---

## 5. Implementation Priority

### Phase 1: Foundation (Critical)
1. Add `unitCost` to `InventoryLot`
2. Propagate cost from `PurchaseReceiveItem` to `InventoryLot`
3. Add `costingMethod` to `Product`
4. Basic cost tracking

### Phase 2: COGS Calculation
1. Implement FIFO cost allocation
2. Implement LIFO cost allocation
3. Implement Weighted Average calculation
4. Store COGS in `DispatchItem`

### Phase 3: Valuation & Reporting
1. Inventory valuation calculations
2. Location-level valuation
3. Product-level valuation
4. Valuation reports

### Phase 4: Advanced Features
1. Standard costing
2. Cost variance tracking
3. Cost history
4. Cost revaluation

---

## 6. Cost Calculation Examples

### FIFO Example
```
Lot 1: 100 units @ $10/unit (received Jan 1)
Lot 2: 50 units @ $12/unit (received Jan 15)

Sell 120 units:
- 100 units from Lot 1 @ $10 = $1,000
- 20 units from Lot 2 @ $12 = $240
- Total COGS = $1,240
```

### LIFO Example
```
Same lots as above

Sell 120 units:
- 50 units from Lot 2 @ $12 = $600
- 70 units from Lot 1 @ $10 = $700
- Total COGS = $1,300
```

### Weighted Average Example
```
Lot 1: 100 units @ $10/unit
Lot 2: 50 units @ $12/unit

Average Cost = (100*10 + 50*12) / 150 = $10.67/unit

Sell 120 units:
- COGS = 120 * $10.67 = $1,280.40
```

---

## 7. Recommendations

### Immediate Actions
1. **Add cost field to InventoryLot** - Critical for any costing method
2. **Propagate cost on receive** - Ensure cost flows from purchase to inventory
3. **Add costing method configuration** - Allow per-product costing method selection

### Short-term (1-2 weeks)
1. Implement Weighted Average Cost (simplest)
2. Implement FIFO (most common for medical supplies)
3. Add COGS calculation to dispatch

### Medium-term (1 month)
1. Implement LIFO
2. Add inventory valuation calculations
3. Create valuation reports

### Long-term (2-3 months)
1. Standard costing
2. Cost variance tracking
3. Cost revaluation workflows

---

## 8. Compliance & Accounting Considerations

### GAAP/IFRS Requirements
- ✅ Cost basis tracking required
- ✅ Consistent costing method per product
- ✅ Inventory valuation at lower of cost or market (not yet implemented)
- ✅ COGS calculation required for financial statements

### Audit Trail
- ✅ Cost changes should be auditable
- ✅ Costing method changes should require approval
- ✅ Cost revaluation should be tracked

---

## Conclusion

**Current State**: The system captures purchase costs but does NOT propagate them to inventory lots, making it impossible to:
- Calculate COGS
- Perform inventory valuation
- Support any costing method

**Critical Gap**: `InventoryLot` model lacks cost field, breaking the cost flow chain.

**Priority**: HIGH - This is a fundamental requirement for enterprise inventory management and financial reporting.












