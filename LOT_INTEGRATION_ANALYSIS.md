# Lot Integration Analysis - Current State & Workflow

## Complete User Workflow

### 1. Items List → View Inventory
**Path**: ItemsList → ProductInventoryView
- User clicks "View Inventory" on a product
- Routes to `/items/${productId}?tab=inventory`
- Shows aggregated inventory by location
- **❌ Does NOT show individual lots**

### 2. No Inventory → Receive Stock
**Path**: ProductInventoryView → ReceiveForm
- If product has no inventory, shows "Receive Stock" button
- Routes to `/purchases/receives/new?productId=${productId}`
- Product is pre-filled in form
- Quantity defaults to 1

### 3. Purchase Receive Form - Lot Management
**Path**: ReceiveForm component

**Lot Section Structure**:
```
Item Details
├── Product Name
├── Quantity to Receive (e.g., 100)
├── Unit Cost
└── Location

Lots Section (below item)
├── "Add Lot" button
└── Lot Cards (one per lot)
    ├── Lot Number (required, auto-generated)
    ├── Expiry Date (optional)
    ├── Quantity (must sum to item quantity)
    ├── Manufacturer Lot Number (optional)
    └── Serial Numbers (optional, comma-separated)
```

**Lot Validation**:
- ✅ Lot quantities must sum to item quantity
- ✅ Lot number required
- ✅ Lot quantity > 0
- ✅ Shows allocation status: "Lots allocated: X / Y"

### 4. Form Submission → Backend Processing

**Backend Flow** (`purchase-receive.service.ts:updateInventory()`):

1. **Validates lot quantities sum to item quantity**
2. **For each lot**:
   - Checks if lot exists (productId + locationId + lotNumber)
   - **If exists**: Updates with weighted average cost
   - **If new**: Creates new InventoryLot record
3. **Updates InventoryLocation** (aggregate level)
4. **Creates InventoryTransaction** (audit trail)

**Key Data Created**:
```typescript
InventoryLot {
  productId: string,
  locationId: string,
  lotNumber: string,
  expiryDate: DateTime | null,
  quantity: number,
  availableQuantity: number,
  reservedQuantity: number,
  unitCost: Decimal,
  totalCost: Decimal,
  receivedDate: DateTime,
  receivedFrom: string | null,
  receiveId: string, // Links to PurchaseReceive
  manufacturerLotNumber: string | null,
  serialNumbers: Json | null
}
```

### 5. Return to Inventory View
**After successful receive**:
- User redirected to product inventory page
- Inventory quantities updated
- **❌ Lots still not visible**

## Current Integration Status

### ✅ What Works

1. **Lot Creation**: Lots are properly created during receive
2. **Lot Storage**: Full lot details stored in database
3. **Lot Uniqueness**: Enforced via unique constraint (productId + locationId + lotNumber)
4. **Cost Tracking**: Each lot tracks its own cost
5. **Receive Linking**: Lots link back to PurchaseReceive
6. **InventoryLocation Sync**: InventoryLocation.quantity = sum of lot quantities

### ❌ What's Missing

1. **Lots Not in API Response**: Product service doesn't include lots
2. **Lots Not Displayed**: ProductInventoryView doesn't show lots
3. **No Lot Management UI**: Can't view/edit lot details after creation
4. **No Lot API Endpoint**: No dedicated endpoint to fetch lots

## Data Flow Analysis

### Current Data Flow
```
Purchase Receive Form
  ↓ (submits with lots)
Backend: PurchaseReceiveService.updateInventory()
  ↓ (creates/updates)
InventoryLot records
  ↓ (aggregates to)
InventoryLocation records
  ↓ (included in)
Product Response (inventoryStatus)
  ↓ (displays)
ProductInventoryView (location-level only)
```

### Missing Link
```
InventoryLot records
  ↓ (NOT included in)
Product Response
  ↓ (so)
ProductInventoryView can't show lots
```

## Schema Relationships

### InventoryLocation (Aggregate)
- **Purpose**: Quick lookup of total stock per location
- **Quantity**: Sum of all lot quantities for product+location
- **Updated**: When lots are created/updated

### InventoryLot (Detail)
- **Purpose**: Track individual batches/lots
- **Uniqueness**: productId + locationId + lotNumber
- **Contains**: Expiry, cost, serial numbers, receive info

### Relationship
```
InventoryLocation.quantity = SUM(InventoryLot.quantity WHERE productId AND locationId)
```

**This relationship is maintained** when lots are created via purchase receive.

## Issues Identified

### 1. Lots Not Returned in Product API
**Location**: `product.service.ts:mapToProductResponse()`
**Issue**: Only includes `inventoryLocations`, not `inventoryLots`
**Impact**: Frontend can't display lot details

### 2. Lots Not Fetched in Product Query
**Location**: `product.service.ts:findOne()`
**Issue**: Doesn't include `inventoryLots` in Prisma query
**Impact**: Lots not available even if we wanted to include them

### 3. Frontend Not Ready for Lots
**Location**: `ProductInventoryView.tsx`
**Issue**: No UI to display lots even if API returned them
**Impact**: Users can't see lot details

## Recommended Implementation

### Phase 1: Backend - Include Lots in API
1. Update `findOne()` to include `inventoryLots` in query
2. Update `mapToProductResponse()` to include lots in `inventoryStatus.locations[].lots`
3. Update DTO to include lots in type definition

### Phase 2: Frontend - Display Lots
1. Update `ProductInventoryView` to show lots per location
2. Add lot table/cards showing:
   - Lot number
   - Quantity
   - Expiry date (with warnings)
   - Received date
   - Cost (if visible to user)

### Phase 3: Enhancements
1. Lot expiry alerts
2. FEFO/FIFO lot selection for dispatches
3. Lot-specific adjustments

## Current Lot Workflow Summary

**Creation**: ✅ Working
- Lots created during purchase receive
- Full details captured
- Properly linked to receive

**Storage**: ✅ Working
- Lots stored in InventoryLot table
- Unique constraint enforced
- Cost tracking per lot

**Aggregation**: ✅ Working
- InventoryLocation updated with sum of lots
- Quantities stay in sync

**Display**: ❌ Missing
- Lots not shown in inventory view
- No way to see lot details after creation
- No lot management UI

**Consumption**: ❓ Unknown
- Need to verify how lots are consumed during dispatch/sales
- FEFO logic implementation status?

## Next Steps

1. **Immediate**: Add lots to product API response
2. **Short-term**: Display lots in ProductInventoryView
3. **Medium-term**: Add lot management features
4. **Long-term**: Implement FEFO/FIFO lot selection

