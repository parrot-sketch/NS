# Lot/Batch Workflow - Comprehensive Analysis

## Executive Summary

The system has a **comprehensive lot tracking system** that integrates deeply with inventory management. Lots are created during purchase receives and track expiry dates, costs, and serial numbers. However, **lots are not currently displayed in the Product Inventory View**, which is a gap in the user experience.

## Complete Workflow: Items List → Receive Stock → Inventory

### Step 1: Items List
**Location**: `client/src/features/items/components/ItemsList.tsx`

**User Action**: Select "View Inventory" for a product
- Routes to: `/items/${item.id}?tab=inventory`
- Shows product details with inventory tab

### Step 2: Product Inventory View
**Location**: `client/src/features/items/components/ProductInventoryView.tsx`

**Current State**:
- Shows inventory summary (total quantity, available, reserved)
- Shows inventory by location (aggregated quantities)
- **❌ DOES NOT show individual lots**

**When No Inventory**:
- Shows "No Inventory Found" message
- Provides "Receive Stock" button
- Routes to: `/purchases/receives/new?productId=${productId}&returnTo=...`

### Step 3: New Purchase Receive Form
**Location**: `client/src/features/purchases/components/ReceiveForm.tsx`

**User Experience**:
1. Product is pre-filled (from `productId` query param)
2. Quantity defaults to 1 (editable)
3. Location selector appears (defaults to default location)
4. **Lots Section** appears below item details

**Lot Management in Form**:
- Each item has a "Lots" section
- User can add multiple lots
- Each lot requires:
  - **Lot Number** (required, auto-generated if not provided)
  - **Expiry Date** (optional)
  - **Quantity** (must sum to item quantity)
  - **Manufacturer Lot Number** (optional)
  - **Serial Numbers** (optional, comma-separated)

**Lot Validation**:
- Lot quantities must sum to item quantity
- Lot number is required for each lot
- Lot quantity must be > 0

### Step 4: Form Submission
**Location**: `client/src/features/purchases/hooks/useReceiveForm.ts`

**What Happens**:
1. Form validates all fields
2. Calls `receiveService.createReceive(data)`
3. Data includes:
   ```typescript
   {
     items: [{
       productId: string,
       quantityReceived: number,
       locationId: string,
       unitPrice: number,
       lots: [{
         lotNumber: string,
         expiryDate?: string,
         quantity: number,
         manufacturerLotNumber?: string,
         serialNumbers?: string[]
       }]
     }]
   }
   ```

### Step 5: Backend Processing
**Location**: `backend/src/modules/purchase-receive/application/services/purchase-receive.service.ts`

**Method**: `updateInventory()` (called from `create()`)

**Process Flow**:

#### 5.1 Validation
- Validates lot quantities sum to item quantity
- Validates location exists and is active
- Validates product can be stored in location

#### 5.2 Lot Creation/Update
For each lot in the receive:

**If Lot Exists** (same productId + locationId + lotNumber):
```typescript
// Update existing lot
- Increment quantity
- Increment availableQuantity
- Recalculate unitCost (weighted average)
- Recalculate totalCost
- Update expiryDate if provided
- Merge serial numbers
```

**If Lot is New**:
```typescript
// Create new InventoryLot record
{
  productId: item.productId,
  locationId: item.locationId,
  lotNumber: lotInfo.lotNumber,
  expiryDate: lotInfo.expiryDate || null,
  quantity: lotInfo.quantity,
  availableQuantity: lotInfo.quantity,
  reservedQuantity: 0,
  receivedDate: new Date(),
  receivedFrom: supplierName,
  receiveId: receiveId, // Links back to PurchaseReceive
  manufacturerLotNumber: lotInfo.manufacturerLotNumber || null,
  serialNumbers: lotInfo.serialNumbers || null,
  unitCost: item.unitCost,
  totalCost: lotCost (quantity * unitCost)
}
```

**If No Lots Provided**:
- Creates a default lot with lot number: `DEFAULT-YYYY-MM-DD`
- Uses same cost tracking logic

#### 5.3 InventoryLocation Update
**After lots are created**:
- Upserts `InventoryLocation` record
- Updates total quantity (sum of all lot quantities)
- Updates available quantity
- Updates cost (if Weighted Average Cost method)

**Key Point**: `InventoryLocation.quantity` = Sum of all `InventoryLot.quantity` for that product+location

#### 5.4 Inventory Transaction
- Creates `InventoryTransaction` record
- Type: `INBOUND`
- Links to receiveId
- Tracks location

### Step 6: Return to Inventory View
**After successful receive**:
- User is redirected back to product inventory page
- Product inventory should now show:
  - Updated quantities by location
  - **❌ But lots are NOT displayed**

## Data Model Relationships

### InventoryLocation (Aggregate Level)
```
Product + Location → InventoryLocation
- quantity: Sum of all lot quantities
- availableQuantity: Sum of all lot available quantities
- reservedQuantity: Sum of all lot reserved quantities
```

### InventoryLot (Detail Level)
```
Product + Location + LotNumber → InventoryLot
- quantity: Quantity in this specific lot
- availableQuantity: Available from this lot
- reservedQuantity: Reserved from this lot
- expiryDate: When this lot expires
- unitCost: Cost per unit for this lot
- totalCost: Total cost (quantity * unitCost)
```

### Key Constraint
```
InventoryLocation.quantity = SUM(InventoryLot.quantity WHERE productId AND locationId)
```

## Current Gaps & Issues

### 1. ❌ Lots Not Displayed in Inventory View
**Issue**: ProductInventoryView shows location-level quantities but not lot-level details

**Impact**: 
- Users can't see which lots exist
- Can't see expiry dates
- Can't see lot numbers
- Can't track lot-specific quantities

**Location**: `client/src/features/items/components/ProductInventoryView.tsx`

### 2. ❌ No API Endpoint to Fetch Lots
**Issue**: Product service doesn't include lots in response

**Current**: `mapToProductResponse()` only includes `inventoryLocations`, not `inventoryLots`

**Location**: `backend/src/modules/product/application/services/product.service.ts:817`

### 3. ⚠️ Lot Quantity Sync
**Issue**: InventoryLocation.quantity should always equal sum of InventoryLot.quantity

**Current**: Both are updated, but no validation ensures they stay in sync

**Risk**: Data inconsistency if lots are modified outside of receive flow

## Lot Integration Points

### 1. Purchase Receive (✅ Working)
- Creates/updates lots
- Links lots to receiveId
- Tracks costs per lot
- Handles expiry dates

### 2. Inventory Adjustments (❓ Unknown)
- Need to check if adjustments can modify lots
- Should adjustments create new lots or update existing?

### 3. Dispatch/Sales (❓ Unknown)
- Need to check if dispatches consume from specific lots
- FEFO (First Expiry First Out) logic?

### 4. Inventory View (❌ Missing)
- Lots not displayed
- No lot-level visibility

## Recommended Enhancements

### 1. Add Lots to Product Response
**Backend**: Update `mapToProductResponse()` to include lots:
```typescript
inventoryStatus: {
  totalQuantity: number,
  totalAvailable: number,
  totalReserved: number,
  locations: [{
    locationId: string,
    locationName: string,
    quantity: number,
    availableQuantity: number,
    lots: [{  // NEW
      lotNumber: string,
      quantity: number,
      availableQuantity: number,
      expiryDate: string | null,
      receivedDate: string,
      unitCost: number
    }]
  }]
}
```

### 2. Display Lots in Inventory View
**Frontend**: Add "Lots" section to ProductInventoryView
- Show lots grouped by location
- Display lot number, quantity, expiry date
- Show expiry warnings
- Allow drill-down to lot details

### 3. Lot Validation
**Backend**: Add validation to ensure:
- InventoryLocation.quantity = SUM(InventoryLot.quantity)
- Run periodic sync job if needed

### 4. Lot-Based Operations
- FEFO/FIFO lot selection for dispatches
- Expiry alerts
- Lot-specific adjustments

## Current Lot Workflow Summary

### ✅ What Works
1. **Lot Creation**: Lots are created during purchase receive
2. **Lot Storage**: Lots are stored with full details (number, expiry, cost, serials)
3. **Lot Uniqueness**: Unique per product+location+lotNumber
4. **Cost Tracking**: Each lot tracks its own unitCost and totalCost
5. **Receive Linking**: Lots link back to PurchaseReceive via receiveId

### ❌ What's Missing
1. **Lot Display**: Lots not shown in inventory view
2. **Lot API**: No endpoint to fetch lots for a product
3. **Lot Visibility**: Users can't see lot details after receiving
4. **Lot Management**: No UI to view/edit lot details

### ⚠️ What Needs Verification
1. **Lot Consumption**: How are lots consumed during dispatch/sales?
2. **Lot Adjustments**: Can lots be adjusted independently?
3. **Lot Expiry**: Are expiry alerts/checks implemented?
4. **Lot Aggregation**: Is InventoryLocation.quantity always in sync with lots?

## Next Steps

1. **Immediate**: Add lots to product API response
2. **Short-term**: Display lots in ProductInventoryView
3. **Medium-term**: Add lot management UI
4. **Long-term**: Implement FEFO/FIFO lot selection

