# Comprehensive Inventory Costing Analysis
## Medical Inventory Management System - Enterprise-Grade Implementation

### Executive Summary
This document provides a comprehensive analysis of inventory costing methods, accounting basis (cash vs accrual), inventoriable costs, and their application to medical inventory management systems. It identifies critical gaps and provides enterprise-grade recommendations.

---

## 1. Inventory Costing Fundamentals

### 1.1 Inventoriable Costs vs Non-Inventoriable Costs

#### Inventoriable Costs (Capitalized to Inventory Asset)
These costs are **directly tied to acquiring products and preparing them for sale**:

1. **Purchase Price** ✅ Currently tracked in `OrderItem.unitPrice` and `PurchaseReceiveItem.unitPrice`
2. **Shipping Fees** ❌ NOT currently tracked separately
3. **Direct Labor** ⚠️ Not applicable for most medical inventory (but may be for custom/sterilized items)
4. **Direct Materials** ⚠️ Not applicable for most medical inventory
5. **Handling Costs** ❌ NOT currently tracked
6. **Storage Costs** ❌ NOT currently tracked (if essential for sale preparation)
7. **Import Duties/Taxes** ❌ NOT currently tracked
8. **Quality Control Costs** ⚠️ Not tracked (may be relevant for medical devices)

#### Non-Inventoriable Costs (Period Costs - Expensed Immediately)
These are **NOT included in inventory valuation**:

- Marketing expenses
- Administrative salaries
- General office expenses
- Overhead costs
- Sales commissions
- Advertising

**Current Gap**: System only tracks purchase price. Missing shipping, handling, and other inventoriable costs.

### 1.2 COGS vs Cost of Inventory

#### Cost of Goods Sold (COGS)
- **Definition**: Cost of all goods sold across every location and channel
- **Accounting Treatment**: Expense on Income Statement
- **Timing**: Recorded when goods are sold/dispatched
- **Current Status**: ❌ NOT calculated or tracked

#### Cost of Inventory (Inventory Asset)
- **Definition**: Total value of inventory on hand
- **Accounting Treatment**: Asset on Balance Sheet
- **Timing**: Recorded continuously as inventory is received
- **Current Status**: ❌ NOT calculated or tracked

**Critical Gap**: System cannot calculate either COGS or inventory valuation because:
1. Cost is not stored in `InventoryLot`
2. No costing method is configured
3. No COGS calculation on dispatch

---

## 2. Accounting Methods: Cash vs Accrual Basis

### 2.1 Current Implementation Analysis

#### Cash Basis Accounting
- **Principle**: Record expenses when cash is paid, income when cash is received
- **Current Support**: ⚠️ Partial - Bills and Invoices track payment status, but transactions are recorded when created, not when paid
- **Gap**: No explicit accounting method configuration

#### Accrual Basis Accounting
- **Principle**: Record income when earned, expenses when incurred (regardless of cash flow)
- **Current Support**: ⚠️ Partial - Transactions recorded on creation, but no double-entry journal entries
- **Gap**: No double-entry accounting system

### 2.2 Critical Gaps

1. **No Accounting Method Configuration**
   - System doesn't know if it's using cash or accrual basis
   - No way to configure per organization/tenant

2. **No Double-Entry Accounting**
   - Transactions don't create journal entries
   - No automatic account postings
   - No balance sheet/income statement integration

3. **No Journal Entry System**
   - Purchase receives don't create:
     - DR: Inventory Asset
     - CR: Accounts Payable (or Cash)
   - Dispatches don't create:
     - DR: COGS
     - CR: Inventory Asset

4. **Account Setup is Silent**
   - Accounts are auto-created during onboarding (✅ Good)
   - But they're never used (❌ Bad)
   - No integration with inventory transactions

---

## 3. Inventory Costing Methods for Medical Inventory

### 3.1 Method Selection Criteria for Medical Inventory

#### Medical Inventory Characteristics:
- ✅ **Expiry dates are critical** - Products expire and become unusable
- ✅ **Regulatory compliance** - FDA, medical device regulations
- ✅ **Lot/batch tracking** - Required for traceability
- ✅ **Sterilization requirements** - Some items require sterilization
- ✅ **Temperature control** - Many items require cold chain
- ✅ **First Expiry First Out (FEFO)** - Preferred over FIFO for medical

### 3.2 Recommended Methods for Medical Inventory

#### 1. FEFO (First Expiry First Out) - **RECOMMENDED**
- **Principle**: Sell items with earliest expiry date first
- **Use Case**: Medical supplies, medications, perishable items
- **Current Support**: ✅ Partial - System tracks expiry dates and uses FEFO in dispatch
- **Gap**: Cost not tracked per lot, so COGS calculation is impossible

#### 2. FIFO (First In, First Out)
- **Principle**: Sell oldest inventory first (by receive date)
- **Use Case**: Non-perishable medical supplies
- **Current Support**: ⚠️ Can be implemented if FEFO not applicable
- **Gap**: Cost not tracked per lot

#### 3. Weighted Average Cost (WAC)
- **Principle**: Average cost of all inventory
- **Use Case**: Homogeneous medical supplies, bulk items
- **Current Support**: ❌ Not supported
- **Gap**: No average cost calculation or tracking

#### 4. Specific Identification
- **Principle**: Track exact cost of specific items (by serial number)
- **Use Case**: High-value medical devices, implants, equipment
- **Current Support**: ⚠️ Partial - Serial numbers tracked, but no cost per serial
- **Gap**: Cost not linked to serial numbers

#### 5. LIFO (Last In, First Out)
- **Principle**: Sell newest inventory first
- **Use Case**: ❌ **NOT RECOMMENDED for medical inventory** (expiry concerns)
- **Regulatory**: ❌ Prohibited under IFRS (only allowed in US)
- **Current Support**: ❌ Not supported

### 3.3 Medical Inventory Costing Method Decision Tree

```
Is the product perishable/expires?
├─ YES → Use FEFO (First Expiry First Out)
│
└─ NO → Is it high-value with serial numbers?
    ├─ YES → Use Specific Identification
    │
    └─ NO → Are costs relatively stable?
        ├─ YES → Use Weighted Average Cost
        │
        └─ NO → Use FIFO (First In, First Out)
```

---

## 4. Current Implementation Gaps

### 4.1 Data Model Gaps

#### Missing Cost Fields
```prisma
// INVENTORY LOT - Missing cost
model InventoryLot {
  unitCost Decimal @map("unit_cost") @db.Decimal(10, 4) // ❌ MISSING
  totalCost Decimal @map("total_cost") @db.Decimal(10, 2) // ❌ MISSING
}

// INVENTORY LOCATION - Missing cost tracking
model InventoryLocation {
  averageCost Decimal? @map("average_cost") @db.Decimal(10, 4) // ❌ MISSING
  totalCost Decimal? @map("total_cost") @db.Decimal(10, 2) // ❌ MISSING
  lastCostUpdate DateTime? @map("last_cost_update") // ❌ MISSING
}

// DISPATCH ITEM - Missing COGS
model DispatchItem {
  unitCost Decimal? @map("unit_cost") @db.Decimal(10, 4) // ❌ MISSING
  totalCost Decimal? @map("total_cost") @db.Decimal(10, 2) // ❌ MISSING
  costingMethodUsed CostingMethod? @map("costing_method_used") // ❌ MISSING
}
```

#### Missing Costing Method Configuration
```prisma
model Product {
  costingMethod CostingMethod @default(FEFO) @map("costing_method") // ❌ MISSING
  standardCost Decimal? @map("standard_cost") @db.Decimal(10, 4) // ❌ MISSING
}
```

#### Missing Inventoriable Cost Components
```prisma
model PurchaseReceiveItem {
  unitPrice Decimal @map("unit_price") // ✅ Purchase price
  shippingCost Decimal? @map("shipping_cost") @db.Decimal(10, 2) // ❌ MISSING
  handlingCost Decimal? @map("handling_cost") @db.Decimal(10, 2) // ❌ MISSING
  importDuty Decimal? @map("import_duty") @db.Decimal(10, 2) // ❌ MISSING
  totalInventoriableCost Decimal @map("total_inventoriable_cost") @db.Decimal(10, 2) // ❌ MISSING
}
```

### 4.2 Business Logic Gaps

#### Cost Propagation
- ❌ Cost from `PurchaseReceiveItem` not copied to `InventoryLot`
- ❌ No calculation of total inventoriable cost
- ❌ No allocation of shipping/handling costs to inventory

#### COGS Calculation
- ❌ No COGS calculation on dispatch
- ❌ No cost allocation based on costing method
- ❌ No journal entry creation

#### Inventory Valuation
- ❌ No total inventory value calculation
- ❌ No location-level valuation
- ❌ No product-level valuation
- ❌ No valuation reports

#### Accounting Integration
- ❌ No double-entry journal entries
- ❌ No automatic account postings
- ❌ No integration with chart of accounts
- ❌ No accounting method configuration

---

## 5. Medical Inventory Specific Requirements

### 5.1 Inventoriable Costs for Medical Inventory

#### Standard Inventoriable Costs:
1. **Purchase Price** ✅ Tracked
2. **Shipping/Freight** ❌ Missing
3. **Import Duties** ❌ Missing (if importing)
4. **FDA Registration Fees** ⚠️ May be inventoriable if per-product
5. **Quality Control Testing** ⚠️ May be inventoriable if per-batch
6. **Sterilization Costs** ⚠️ May be inventoriable if per-item
7. **Cold Chain Handling** ⚠️ May be inventoriable if essential

#### Non-Inventoriable (Period Costs):
- General warehouse overhead
- Administrative costs
- Marketing expenses
- Regulatory compliance (general, not per-product)

### 5.2 FEFO Implementation Requirements

#### Current FEFO Support:
- ✅ Expiry date tracking in `InventoryLot`
- ✅ FEFO lot selection in dispatch service
- ❌ Cost not tracked per lot (breaks COGS calculation)

#### Required Enhancements:
1. Store cost per lot (from receive)
2. Calculate COGS using lot costs in FEFO order
3. Update inventory valuation based on remaining lots

### 5.3 Regulatory Compliance

#### IFRS Requirements:
- ✅ Consistent costing method per product category
- ❌ LIFO not allowed (system doesn't support, which is good)
- ❌ Inventory valuation at lower of cost or market (not implemented)
- ❌ Cost basis documentation required

#### GAAP Requirements (US):
- ✅ Consistent costing method
- ⚠️ LIFO allowed (but not recommended for medical)
- ❌ Lower of cost or market (not implemented)
- ❌ Cost basis documentation required

#### Medical Device Regulations:
- ✅ Lot/batch tracking (implemented)
- ✅ Serial number tracking (implemented)
- ❌ Cost per lot for traceability (missing)
- ❌ Cost history for audit trail (missing)

---

## 6. Required Schema Enhancements

### 6.1 Core Costing Fields

```prisma
enum CostingMethod {
  FEFO              // First Expiry First Out (RECOMMENDED for medical)
  FIFO              // First In First Out
  LIFO              // Last In First Out (IFRS prohibited, US only)
  WEIGHTED_AVERAGE  // Weighted Average Cost
  SPECIFIC_ID       // Specific Identification
  STANDARD_COST     // Standard Costing
}

model Product {
  // ... existing fields
  costingMethod CostingMethod @default(FEFO) @map("costing_method")
  standardCost Decimal? @map("standard_cost") @db.Decimal(10, 4)
}

model InventoryLocation {
  // ... existing fields
  averageCost Decimal? @map("average_cost") @db.Decimal(10, 4)
  totalCost Decimal? @map("total_cost") @db.Decimal(10, 2)
  lastCostUpdate DateTime? @map("last_cost_update")
}

model InventoryLot {
  // ... existing fields
  unitCost Decimal @map("unit_cost") @db.Decimal(10, 4) // REQUIRED
  totalCost Decimal @map("total_cost") @db.Decimal(10, 2) // Calculated
}

model PurchaseReceiveItem {
  // ... existing fields
  unitPrice Decimal @map("unit_price") // Purchase price
  shippingCost Decimal? @map("shipping_cost") @db.Decimal(10, 2)
  handlingCost Decimal? @map("handling_cost") @db.Decimal(10, 2)
  importDuty Decimal? @map("import_duty") @db.Decimal(10, 2)
  otherCosts Decimal? @map("other_costs") @db.Decimal(10, 2) // QC, sterilization, etc.
  totalInventoriableCost Decimal @map("total_inventoriable_cost") @db.Decimal(10, 2)
  unitInventoriableCost Decimal @map("unit_inventoriable_cost") @db.Decimal(10, 4) // totalInventoriableCost / quantity
}

model DispatchItem {
  // ... existing fields
  unitCost Decimal? @map("unit_cost") @db.Decimal(10, 4) // COGS per unit
  totalCost Decimal? @map("total_cost") @db.Decimal(10, 2) // Total COGS
  costingMethodUsed CostingMethod? @map("costing_method_used")
}
```

### 6.2 Accounting Integration

```prisma
enum AccountingMethod {
  CASH      // Cash basis accounting
  ACCRUAL   // Accrual basis accounting
}

model Organization { // If multi-tenant, or add to existing config
  accountingMethod AccountingMethod @default(ACCRUAL) @map("accounting_method")
}

model JournalEntry {
  id String @id @default(uuid())
  entryNumber String @unique @map("entry_number")
  entryDate DateTime @default(now()) @map("entry_date")
  description String?
  referenceType String? @map("reference_type") // PurchaseReceive, Dispatch, etc.
  referenceId String? @map("reference_id")
  
  lines JournalEntryLine[]
  
  createdAt DateTime @default(now()) @map("created_at")
  createdById String @map("created_by_id")
  
  @@index([entryDate])
  @@index([referenceType, referenceId])
  @@map("journal_entries")
}

model JournalEntryLine {
  id String @id @default(uuid())
  entryId String @map("entry_id")
  accountId String @map("account_id")
  debit Decimal? @map("debit") @db.Decimal(10, 2)
  credit Decimal? @map("credit") @db.Decimal(10, 2)
  description String?
  
  entry JournalEntry @relation(fields: [entryId], references: [id], onDelete: Cascade)
  account Account @relation(fields: [accountId], references: [id])
  
  @@index([entryId])
  @@index([accountId])
  @@map("journal_entry_lines")
}
```

---

## 7. Implementation Roadmap

### Phase 1: Foundation (Week 1-2)
**Priority: CRITICAL**

1. **Schema Changes**
   - Add `unitCost` to `InventoryLot`
   - Add `costingMethod` to `Product`
   - Add inventoriable cost fields to `PurchaseReceiveItem`
   - Add cost fields to `InventoryLocation`

2. **Cost Propagation**
   - Calculate total inventoriable cost on receive
   - Store cost in `InventoryLot`
   - Update `InventoryLocation` average cost (for WAC)

3. **Basic Cost Tracking**
   - Ensure cost flows from purchase → receive → lot
   - Validate cost data integrity

### Phase 2: COGS Calculation (Week 3-4)
**Priority: HIGH**

1. **FEFO COGS Implementation**
   - Calculate COGS using FEFO (expiry-based)
   - Store COGS in `DispatchItem`
   - Support lot-level cost allocation

2. **FIFO COGS Implementation**
   - Calculate COGS using FIFO (receive date-based)
   - Store COGS in `DispatchItem`

3. **Weighted Average Implementation**
   - Recalculate average cost on each receive
   - Use average cost for COGS calculation

### Phase 3: Accounting Integration (Week 5-6)
**Priority: HIGH**

1. **Journal Entry System**
   - Create journal entries on purchase receive
   - Create journal entries on dispatch
   - Support both cash and accrual basis

2. **Account Postings**
   - DR: Inventory Asset, CR: Accounts Payable (on receive)
   - DR: COGS, CR: Inventory Asset (on dispatch)
   - DR: Accounts Receivable, CR: Sales Revenue (on invoice)

3. **Accounting Method Configuration**
   - Add accounting method to organization/config
   - Adjust journal entry timing based on method

### Phase 4: Valuation & Reporting (Week 7-8)
**Priority: MEDIUM**

1. **Inventory Valuation**
   - Calculate total inventory value
   - Location-level valuation
   - Product-level valuation
   - Valuation by costing method

2. **Reports**
   - Inventory valuation report
   - COGS report
   - Cost analysis report
   - Stock discrepancy impact on valuation

### Phase 5: Advanced Features (Week 9+)
**Priority: LOW**

1. **Specific Identification**
   - Link cost to serial numbers
   - Track cost per serialized item

2. **Standard Costing**
   - Standard cost per product
   - Variance tracking
   - Variance analysis reports

3. **Cost Revaluation**
   - Lower of cost or market
   - Write-down workflows
   - Revaluation journal entries

---

## 8. Stock Discrepancy & Reconciliation Impact

### 8.1 Current Discrepancy Handling

**Current Implementation:**
- ✅ `InventoryAdjustment` model exists
- ✅ Tracks quantity before/after
- ❌ Does NOT track cost impact
- ❌ Does NOT create journal entries
- ❌ Does NOT update inventory valuation

### 8.2 Cost Impact of Discrepancies

#### Overstated Inventory:
- **Impact**: COGS is artificially lowered
- **Example**: System shows 100 units, actual is 90 units
  - If 10 units "disappear" (theft, damage, etc.)
  - Inventory value is overstated
  - COGS is understated (if not adjusted)
  - **Result**: Profit is overstated

#### Understated Inventory:
- **Impact**: COGS is artificially increased
- **Example**: System shows 90 units, actual is 100 units
  - If 10 units found (counting error, etc.)
  - Inventory value is understated
  - COGS is overstated (if not adjusted)
  - **Result**: Profit is understated

### 8.3 Required Enhancements

1. **Cost Calculation on Adjustment**
   - Calculate cost of adjusted quantity
   - Use appropriate costing method
   - Store cost impact in adjustment

2. **Journal Entries for Adjustments**
   - Loss: DR: COGS (or Loss account), CR: Inventory Asset
   - Gain: DR: Inventory Asset, CR: COGS (or Gain account)

3. **Valuation Updates**
   - Recalculate inventory valuation after adjustment
   - Update location/product totals

---

## 9. Recommendations for Medical Inventory

### 9.1 Default Costing Method
**Recommendation: FEFO (First Expiry First Out)**
- Medical inventory has expiry dates
- Regulatory compliance requires expiry-based rotation
- System already supports FEFO lot selection
- Need to add cost tracking to make it complete

### 9.2 Inventoriable Costs Configuration
**Recommendation: Flexible Cost Components**
- Allow configuration of which costs are inventoriable
- Default: Purchase price + shipping + handling
- Optional: Import duties, QC costs, sterilization costs
- Per-product or per-category configuration

### 9.3 Accounting Method
**Recommendation: Accrual Basis (Default)**
- Required for GAAP/IFRS compliance
- More accurate financial reporting
- Better for inventory management
- Allow cash basis for small businesses (optional)

### 9.4 Cost Tracking Requirements
**Recommendation: Lot-Level Cost Tracking**
- Store cost per lot (required for FEFO/FIFO)
- Track cost history for audit trail
- Support cost revaluation (lower of cost or market)
- Document cost basis for regulatory compliance

---

## 10. Critical Success Factors

### 10.1 Data Integrity
- ✅ Cost must flow from purchase → receive → lot
- ✅ Cost must be immutable (or tracked with history)
- ✅ Costing method must be consistent per product
- ✅ Cost calculations must be auditable

### 10.2 Performance
- ✅ Cost calculations must be efficient
- ✅ Inventory valuation must be fast
- ✅ COGS calculation must not slow dispatch
- ✅ Consider caching for frequently accessed costs

### 10.3 Compliance
- ✅ Support IFRS and GAAP requirements
- ✅ Document cost basis for audit
- ✅ Support regulatory reporting
- ✅ Maintain cost history for traceability

---

## Conclusion

**Current State**: System captures purchase costs but does NOT:
- Store cost in inventory lots
- Calculate COGS
- Perform inventory valuation
- Create accounting journal entries
- Support proper costing methods

**Critical Gaps**:
1. `InventoryLot` missing cost field (breaks entire cost flow)
2. No costing method configuration
3. No COGS calculation
4. No accounting integration
5. No inventory valuation

**Priority**: **CRITICAL** - This is fundamental for:
- Financial reporting
- Tax compliance
- Business decision-making
- Regulatory compliance (medical inventory)

**Next Steps**: Implement Phase 1 (Foundation) immediately to establish cost tracking infrastructure.












