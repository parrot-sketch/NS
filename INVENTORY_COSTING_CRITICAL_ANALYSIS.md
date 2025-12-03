# Inventory Costing - Critical Gap Analysis

## Executive Summary

Your system has **solid foundations** for inventory costing with inventoriable cost tracking, lot-level cost storage, and multiple costing methods. However, there are **critical gaps** in COGS calculation, costing method implementation, and financial reporting that need immediate attention.

## Current State Assessment

### ✅ What's Working Well

1. **Inventoriable Cost Components** ✅
   - Purchase price, shipping, handling, import duty, other costs tracked
   - `calculateInventoriableCost()` properly sums all components
   - Stored in `PurchaseReceiveItem` with `totalInventoriableCost` and `unitInventoriableCost`

2. **Lot-Level Cost Tracking** ✅
   - Each `InventoryLot` stores `unitCost` and `totalCost`
   - Costs properly assigned when lots are created during receive
   - Weighted average cost calculated when updating existing lots

3. **Costing Method Infrastructure** ✅
   - `CostingMethod` enum supports: FEFO, FIFO, LIFO, WEIGHTED_AVERAGE, SPECIFIC_ID, STANDARD_COST
   - Product model has `costingMethod` field
   - Weighted Average Cost method partially implemented

4. **Location-Level Cost Aggregation** ✅
   - `InventoryLocation` has `averageCost`, `totalCost`, `lastCostUpdate`
   - Weighted average calculated for WEIGHTED_AVERAGE method

5. **FEFO Lot Selection** ✅
   - Dispatch service implements FEFO (First Expiry First Out)
   - Properly selects lots based on expiry date

### ❌ Critical Gaps

## Gap 1: COGS Calculation Missing

**Issue**: When inventory is sold/dispatched, **COGS is NOT calculated or recorded**.

**Current Behavior**:
- Dispatch service updates lot quantities ✅
- Dispatch service updates InventoryLocation quantities ✅
- Dispatch service creates InventoryTransaction ✅
- **BUT**: No COGS calculation or journal entry ❌

**Impact**:
- Cannot calculate gross profit
- Cannot generate accurate P&L statements
- Inventory valuation on balance sheet may be incorrect
- Tax reporting incomplete

**What Should Happen**:
```typescript
// When dispatch is shipped:
1. Calculate COGS = sum of (lot.unitCost * quantity) for each lot consumed
2. Create journal entry:
   - Debit: COGS Account (expense)
   - Credit: Inventory Account (asset)
3. Store COGS in DispatchItem or separate COGS record
4. Update inventory valuation
```

**Location**: `backend/src/modules/dispatch/application/services/dispatch.service.ts:updateInventoryForDispatch()`

## Gap 2: Costing Methods Not Fully Implemented

### 2.1 FIFO Implementation Missing
**Issue**: FIFO (First In First Out) is not implemented for dispatch/sales.

**Current**: Only FEFO is implemented in dispatch service.

**What's Needed**:
- Select lots by `receivedDate` (oldest first)
- Calculate COGS from oldest lots first

### 2.2 LIFO Implementation Missing
**Issue**: LIFO (Last In First Out) is not implemented.

**What's Needed**:
- Select lots by `receivedDate` (newest first)
- Calculate COGS from newest lots first
- **Note**: LIFO prohibited under IFRS (only US allowed)

### 2.3 Weighted Average Cost - Incomplete
**Issue**: WAC is calculated on receive, but not used for COGS calculation.

**Current**: 
- WAC calculated and stored in `InventoryLocation.averageCost` ✅
- But dispatch doesn't use it for COGS ❌

**What's Needed**:
- Use `InventoryLocation.averageCost` for COGS when costing method is WEIGHTED_AVERAGE
- No need to select specific lots (all units have same cost)

### 2.4 Specific Identification - Not Implemented
**Issue**: SPECIFIC_ID method requires manual lot selection, but no validation.

**What's Needed**:
- Allow user to manually select specific lots
- Validate selected lots match product costing method
- Calculate COGS from selected lot costs

### 2.5 Standard Cost - Not Implemented
**Issue**: STANDARD_COST method not implemented.

**What's Needed**:
- Use `Product.standardCost` for all COGS calculations
- Track variances between standard and actual costs
- Store variance in separate account

## Gap 3: DispatchItem Missing Cost Fields

**Issue**: `DispatchItem` model doesn't store cost information.

**Current Schema**:
```prisma
model DispatchItem {
  id: string
  dispatchId: string
  productId: string
  quantity: number
  unitPrice: Decimal  // Selling price, not cost
  // ❌ No cost fields
}
```

**What's Needed**:
```prisma
model DispatchItem {
  // ... existing fields ...
  unitCost: Decimal?        // Cost per unit (from lot costing)
  totalCost: Decimal?       // Total COGS (unitCost * quantity)
  costingMethod: CostingMethod?  // Method used for this dispatch
}
```

**Location**: `backend/prisma/schema.prisma`

## Gap 4: No COGS Journal Entries

**Issue**: No accounting journal entries created for COGS.

**What's Needed**:
- When dispatch is shipped, create journal entry:
  ```
  Debit:  COGS Account (expense)
  Credit: Inventory Account (asset)
  ```
- Amount = sum of (lot.unitCost * quantity) for all lots consumed
- Link journal entry to dispatch for audit trail

**Location**: Need new service or extend existing accounting service

## Gap 5: Inventory Valuation Not Calculated

**Issue**: No aggregate inventory valuation calculation.

**What's Needed**:
- Calculate total inventory value = sum of (InventoryLocation.totalCost) or sum of (InventoryLot.totalCost)
- Report by location, product, category
- Compare to balance sheet inventory account balance
- Reconcile differences

## Gap 6: Costing Method Selection in UI

**Issue**: Frontend form shows limited costing methods.

**Current Frontend**:
```typescript
<option value="FIFO">FIFO (First In, First Out)</option>
<option value="LIFO">LIFO (Last In, First Out)</option>
<option value="AVERAGE">Average Cost</option>
```

**Problems**:
1. Missing FEFO (default method)
2. Missing SPECIFIC_ID
3. Missing STANDARD_COST
4. Value "AVERAGE" doesn't match backend "WEIGHTED_AVERAGE"

**Location**: `client/src/features/items/components/ItemFormInventorySection.tsx`

## Gap 7: No Cost Reporting

**Issue**: No reports showing:
- Inventory valuation by location/product
- COGS by period/product
- Cost variances (standard vs actual)
- Gross profit margins

## Gap 8: Tax and Regulatory Compliance

**Issue**: No validation for:
- LIFO usage outside US (IFRS prohibition)
- Costing method consistency (can't change mid-year)
- Inventory valuation for tax reporting

## Gap 9: Retail Inventory Method Not Supported

**Issue**: System doesn't support Retail Inventory Method.

**Note**: This may be intentional if you're not a retail business, but worth noting.

## Gap 10: Cost Updates Not Handled

**Issue**: What happens when:
- Purchase price changes after inventory is received?
- Standard cost is updated?
- Need to revalue inventory?

**Current**: No mechanism to handle cost updates or revaluations.

## Recommended Implementation Priority

### Phase 1: Critical (Immediate)
1. **Add COGS calculation to dispatch service**
   - Calculate COGS based on costing method
   - Store in DispatchItem
   - Create journal entries

2. **Fix costing method selection in UI**
   - Add all methods (FEFO, FIFO, LIFO, WEIGHTED_AVERAGE, SPECIFIC_ID, STANDARD_COST)
   - Map frontend values to backend enum

3. **Implement FIFO for dispatch**
   - Select lots by receivedDate (oldest first)
   - Calculate COGS from selected lots

### Phase 2: High Priority (Short-term)
4. **Implement LIFO for dispatch**
   - With IFRS compliance warning

5. **Complete Weighted Average Cost**
   - Use InventoryLocation.averageCost for COGS

6. **Add cost fields to DispatchItem**
   - unitCost, totalCost, costingMethod

### Phase 3: Medium Priority (Medium-term)
7. **Implement Standard Cost**
   - Use Product.standardCost for COGS
   - Track variances

8. **Add inventory valuation reports**
   - Total inventory value
   - By location/product/category

9. **Add COGS reporting**
   - COGS by period
   - Gross profit analysis

### Phase 4: Long-term
10. **Cost revaluation mechanism**
11. **Retail Inventory Method** (if needed)
12. **Advanced variance analysis**

## Implementation Details

### COGS Calculation Logic

```typescript
async calculateCOGS(
  productId: string,
  locationId: string,
  quantity: number,
  costingMethod: CostingMethod
): Promise<number> {
  switch (costingMethod) {
    case 'FEFO':
      return this.calculateCOGSFEFO(productId, locationId, quantity);
    case 'FIFO':
      return this.calculateCOGSFIFO(productId, locationId, quantity);
    case 'LIFO':
      return this.calculateCOGSLIFO(productId, locationId, quantity);
    case 'WEIGHTED_AVERAGE':
      return this.calculateCOGSWeightedAverage(productId, locationId, quantity);
    case 'SPECIFIC_ID':
      // User must select lots manually
      return this.calculateCOGSSpecific(lotIds, quantities);
    case 'STANDARD_COST':
      return this.calculateCOGSStandard(productId, quantity);
  }
}
```

### Dispatch Service Update

```typescript
// In updateInventoryForDispatch()
for (const lotItem of lotItems) {
  const lot = await this.prisma.inventoryLot.findUnique({
    where: { id: lotItem.lotId },
    select: { unitCost: true }
  });
  
  const itemCOGS = Number(lot.unitCost) * lotItem.quantity;
  totalCOGS += itemCOGS;
}

// Store COGS in DispatchItem
await this.prisma.dispatchItem.update({
  where: { id: item.id },
  data: {
    unitCost: totalCOGS / item.quantity,
    totalCost: totalCOGS,
    costingMethod: product.costingMethod
  }
});

// Create journal entry
await this.accountingService.createJournalEntry({
  entries: [
    { accountId: cogsAccountId, debit: totalCOGS, credit: 0 },
    { accountId: inventoryAccountId, debit: 0, credit: totalCOGS }
  ],
  referenceId: dispatchId,
  referenceType: 'DISPATCH'
});
```

## Compliance Considerations

1. **IFRS Compliance**: LIFO prohibited - add validation/warning
2. **GAAP Compliance**: All methods allowed in US
3. **Tax Reporting**: Costing method must be consistent (can't change mid-year)
4. **Audit Trail**: All cost calculations must be traceable

## Testing Requirements

1. Test each costing method with multiple lots
2. Verify COGS matches expected calculations
3. Test journal entry creation
4. Test inventory valuation accuracy
5. Test costing method changes (should be restricted)

## Conclusion

Your system has excellent foundations for inventory costing, but **COGS calculation is the critical missing piece**. Without it, you cannot:
- Calculate gross profit
- Generate accurate financial statements
- Comply with accounting standards
- Make informed pricing decisions

**Priority**: Implement COGS calculation immediately, starting with FEFO (your default method), then FIFO and Weighted Average.

