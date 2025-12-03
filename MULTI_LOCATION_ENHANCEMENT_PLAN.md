# Multi-Location Enhancement Plan

## Overview
This document outlines the comprehensive changes needed to make ALL existing features location-aware. Since we're in development and can reset data, we'll make location support foundational across the entire system.

---

## Core Principle
**Every inventory operation must specify a location.** Stock is no longer global - it's tracked per location via `InventoryLocation`.

---

## 1. Database & Schema Changes

### ✅ Completed
- [x] `Location` model created
- [x] `InventoryLocation` model created (product + location stock)
- [x] `InventoryTransaction.locationId` added
- [x] Migration created

### 🔄 Changes Needed
- [ ] **Deprecate `Product.stockQuantity`** - Remove from queries, use `InventoryLocation` aggregation instead
- [ ] **Add `locationId` to all inventory-affecting operations**:
  - Purchase Receive items
  - Inventory Adjustment items
  - Sales Order fulfillment
  - Dispatch items
  - Invoice fulfillment

---

## 2. Backend Service Enhancements

### 2.1 Product Service (`product.service.ts`)
**Current State**: Uses `Product.stockQuantity` directly

**Changes Needed**:
- [ ] **`findAll()`**: Add location filtering, return stock per location
- [ ] **`findOne()`**: Include `inventoryLocations` with stock per location
- [ ] **`create()`**: Optionally create initial `InventoryLocation` entries
- [ ] **Stock queries**: Replace `stockQuantity` with aggregated `InventoryLocation` data
- [ ] **Low stock alerts**: Calculate per-location using `InventoryLocation.minStockLevel`

**New Methods**:
- `getStockByLocation(productId, locationId)`
- `getAllLocationStock(productId)`
- `updateLocationStock(productId, locationId, quantity)`

---

### 2.2 Purchase Receive Service (`purchase-receive.service.ts`)
**Current State**: Updates `Product.stockQuantity` directly

**Changes Needed**:
- [ ] **`CreatePurchaseReceiveDto`**: Add `locationId` (required)
- [ ] **`CreatePurchaseReceiveItemDto`**: Add `locationId` per item (optional, defaults to receive location)
- [ ] **`updateInventory()`**: 
  - Update `InventoryLocation.quantity` instead of `Product.stockQuantity`
  - Create `InventoryLocation` if it doesn't exist
  - Set `locationId` on `InventoryTransaction`
- [ ] **Validation**: Ensure location exists and is active

**Impact**: All received goods must specify destination location

---

### 2.3 Inventory Adjustment Service (`inventory-adjustment.service.ts`)
**Current State**: Updates `Product.stockQuantity` directly

**Changes Needed**:
- [ ] **`CreateInventoryAdjustmentItemDto`**: Add `locationId` (required)
- [ ] **`create()`**: 
  - Validate location exists
  - Get current stock from `InventoryLocation`, not `Product.stockQuantity`
  - Update `InventoryLocation.quantity` instead of `Product.stockQuantity`
  - Set `locationId` on `InventoryTransaction`
- [ ] **`findAll()`**: Filter by location
- [ ] **`findOne()`**: Include location information

**Impact**: Adjustments are now per-location, not global

---

### 2.4 Sales Order Service (`sales-order.service.ts`)
**Current State**: No location awareness

**Changes Needed**:
- [ ] **`CreateSalesOrderItemDto`**: Add `locationId` (optional, for fulfillment)
- [ ] **Stock validation**: Check `InventoryLocation.availableQuantity` instead of `Product.stockQuantity`
- [ ] **Fulfillment**: When creating invoice/dispatch, deduct from specified location
- [ ] **`findAll()`**: Filter by fulfillment location

**Impact**: Sales orders can specify source location for fulfillment

---

### 2.5 Dispatch Service (`dispatch.service.ts`)
**Current State**: No location awareness

**Changes Needed**:
- [ ] **`CreateDispatchDto`**: Add `sourceLocationId` (required)
- [ ] **`CreateDispatchItemDto`**: Add `locationId` per item (optional, defaults to dispatch location)
- [ ] **`create()`**: 
  - Validate stock availability in source location
  - Deduct from `InventoryLocation` when status changes to SHIPPED
  - Create `InventoryTransaction` with `locationId`
- [ ] **Stock deduction**: Only when status is SHIPPED or DELIVERED

**Impact**: Dispatches track source location and deduct from correct location

---

### 2.6 Invoice Service (`invoice.service.ts`)
**Current State**: No location awareness

**Changes Needed**:
- [ ] **`CreateInvoiceDto`**: Add `sourceLocationId` (optional, from sales order)
- [ ] **Fulfillment**: When invoice is created from sales order, deduct stock from location
- [ ] **Stock validation**: Check `InventoryLocation` availability

**Impact**: Invoices track which location fulfilled the order

---

### 2.7 Dashboard Service (`dashboard.service.ts`)
**Current State**: Uses `Product.stockQuantity` for calculations

**Changes Needed**:
- [ ] **Low stock query**: Use `InventoryLocation` with location filtering
- [ ] **Inventory value**: Aggregate from `InventoryLocation` (quantity * unitPrice)
- [ ] **Add location filter**: Support filtering dashboard data by location
- [ ] **Per-location KPIs**: Show metrics per location or aggregate across all

**Impact**: Dashboard becomes location-aware

---

### 2.8 New: Stock Transfer Service
**New Feature**: Transfer stock between locations

**Required**:
- [ ] **`StockTransfer` model**: Track transfers between locations
- [ ] **`StockTransferService`**: 
  - Create transfer (source location → destination location)
  - Validate source location has sufficient stock
  - Update both `InventoryLocation` entries
  - Create `InventoryTransaction` records (OUTBOUND from source, INBOUND to destination)
- [ ] **API endpoints**: CRUD for stock transfers

---

## 3. Frontend Enhancements

### 3.1 Location Management
**Status**: ✅ Basic CRUD implemented

**Enhancements Needed**:
- [ ] **Location selector component**: Reusable dropdown/combobox
- [ ] **Default location setting**: User preference for default location
- [ ] **Location context**: Global state for current selected location

---

### 3.2 Product/Items Module
**Current State**: Shows global stock

**Changes Needed**:
- [ ] **Product list**: Show stock per location (expandable or tabs)
- [ ] **Product detail**: Location-wise stock breakdown
- [ ] **Product form**: 
  - Initial stock setup per location
  - Location-specific min/max levels
- [ ] **Stock queries**: Filter by location

---

### 3.3 Purchase Module
**Current State**: No location selection

**Changes Needed**:
- [ ] **Purchase Order Form**: Add location selector (destination for receiving)
- [ ] **Purchase Receive Form**: 
  - Location selector (required)
  - Per-item location override (optional)
- [ ] **Purchase Receive List**: Show location column
- [ ] **Stock updates**: Show which location received stock

---

### 3.4 Inventory Adjustments
**Current State**: Global adjustments

**Changes Needed**:
- [ ] **Adjustment Form**: 
  - Location selector (required)
  - Show current stock per location
  - Location-specific adjustments
- [ ] **Adjustment List**: Filter by location
- [ ] **Stock display**: Show location in adjustment details

---

### 3.5 Sales Module
**Current State**: No location awareness

**Changes Needed**:
- [ ] **Sales Order Form**: 
  - Source location selector (for fulfillment)
  - Stock availability check per location
- [ ] **Sales Order List**: Filter by fulfillment location
- [ ] **Stock validation**: Check location-specific availability

---

### 3.6 Dispatch Module
**Current State**: No location awareness

**Changes Needed**:
- [ ] **Dispatch Form**: 
  - Source location selector (required)
  - Stock availability validation
- [ ] **Dispatch List**: Show source location
- [ ] **Stock deduction**: Show location in transaction history

---

### 3.7 Dashboard
**Current State**: Global metrics

**Changes Needed**:
- [ ] **Location filter**: Dropdown to filter by location or "All Locations"
- [ ] **Per-location widgets**: Option to view metrics per location
- [ ] **Low stock alerts**: Per-location alerts
- [ ] **Inventory value**: Per-location breakdown

---

### 3.8 Onboarding/Getting Started
**Current State**: Basic module setup

**Changes Needed**:
- [ ] **Location setup step**: 
  - Create at least one location (required)
  - Set default location
  - Create common locations (Warehouse, Pharmacy, etc.)
- [ ] **Update progress tracking**: Include location setup

---

### 3.9 New: Stock Transfer UI
**New Feature**: Transfer stock between locations

**Required**:
- [ ] **Transfer form**: 
  - Source location selector
  - Destination location selector
  - Product and quantity selection
  - Transfer reason
- [ ] **Transfer list**: View all transfers
- [ ] **Transfer history**: Track transfer transactions

---

## 4. API & DTO Changes

### 4.1 DTOs Requiring `locationId`
- [ ] `CreatePurchaseReceiveDto` - Add `locationId: string`
- [ ] `CreatePurchaseReceiveItemDto` - Add `locationId?: string` (optional, defaults to receive location)
- [ ] `CreateInventoryAdjustmentItemDto` - Add `locationId: string`
- [ ] `CreateSalesOrderItemDto` - Add `locationId?: string` (for fulfillment)
- [ ] `CreateDispatchDto` - Add `sourceLocationId: string`
- [ ] `CreateDispatchItemDto` - Add `locationId?: string`
- [ ] `CreateInvoiceDto` - Add `sourceLocationId?: string`

### 4.2 Query DTOs Requiring Location Filter
- [ ] `ProductQueryDto` - Add `locationId?: string`
- [ ] `InventoryAdjustmentQueryDto` - Add `locationId?: string`
- [ ] `SalesOrderQueryDto` - Add `locationId?: string`
- [ ] `DispatchQueryDto` - Add `locationId?: string`
- [ ] `DashboardQueryDto` - Add `locationId?: string` (new)

### 4.3 Response DTOs Including Location Data
- [ ] `ProductResponseDto` - Include `inventoryLocations: InventoryLocationDto[]`
- [ ] `InventoryTransactionResponseDto` - Include `location: LocationDto`
- [ ] All inventory-related responses should include location info

---

## 5. Business Logic Changes

### 5.1 Stock Availability
**Current**: `Product.stockQuantity >= required`

**New**: 
```typescript
// Check availability in specific location
const inventoryLocation = await getInventoryLocation(productId, locationId);
return inventoryLocation.availableQuantity >= required;
```

### 5.2 Stock Updates
**Current**: `Product.stockQuantity += quantity`

**New**:
```typescript
// Update location-specific stock
await upsertInventoryLocation(productId, locationId, {
  quantity: { increment: quantity },
  availableQuantity: { increment: quantity }
});
```

### 5.3 Stock Queries
**Current**: `SELECT stock_quantity FROM products WHERE id = ?`

**New**:
```typescript
// Get stock for specific location
SELECT quantity, available_quantity 
FROM inventory_locations 
WHERE product_id = ? AND location_id = ?

// Get total stock across all locations
SELECT SUM(quantity) as total_stock
FROM inventory_locations
WHERE product_id = ?
```

---

## 6. Migration Strategy

Since we're in development and can reset data:

1. **Remove old data** (if needed):
   ```sql
   TRUNCATE TABLE inventory_transactions;
   TRUNCATE TABLE inventory_adjustments CASCADE;
   TRUNCATE TABLE purchase_receives CASCADE;
   -- etc.
   ```

2. **Ensure default location exists**:
   - Migration already creates default location
   - Or require location creation in onboarding

3. **Update all services** to use `InventoryLocation` instead of `Product.stockQuantity`

4. **Update all DTOs** to include location fields

5. **Update all frontend forms** to include location selection

---

## 7. Implementation Priority

### Phase 1: Core Inventory Operations (Critical)
1. ✅ Location CRUD (Done)
2. 🔄 Purchase Receive - Location support
3. 🔄 Inventory Adjustment - Location support
4. 🔄 Product Service - Location-aware stock queries

### Phase 2: Sales & Fulfillment
5. Sales Order - Location selection
6. Dispatch - Source location tracking
7. Invoice - Location tracking

### Phase 3: UI & UX
8. Location selector component
9. Product list/detail - Location stock display
10. Dashboard - Location filtering
11. Onboarding - Location setup

### Phase 4: Advanced Features
12. Stock Transfer feature
13. Multi-location reports
14. Location-based permissions (future)

---

## 8. Testing Checklist

For each enhanced feature:
- [ ] Create location
- [ ] Receive goods to location
- [ ] Verify stock appears in correct location
- [ ] Adjust stock in location
- [ ] Create sales order with location
- [ ] Fulfill from location
- [ ] Verify stock deducted from correct location
- [ ] Transfer stock between locations
- [ ] Verify transactions have locationId
- [ ] Dashboard shows location-filtered data

---

## 9. Breaking Changes

### API Breaking Changes
- `CreatePurchaseReceiveDto` now requires `locationId`
- `CreateInventoryAdjustmentItemDto` now requires `locationId`
- `CreateDispatchDto` now requires `sourceLocationId`
- Product stock queries now return location-specific data

### Database Breaking Changes
- `Product.stockQuantity` should not be used for new operations
- All inventory operations must specify `locationId`

---

## 10. Documentation Updates

- [ ] Update API documentation with location fields
- [ ] Update user guide with location setup
- [ ] Update developer guide with location architecture
- [ ] Add location examples to API docs

---

## Summary

This is a **comprehensive refactoring** that makes location support foundational. Every inventory operation becomes location-aware, ensuring accurate multi-location tracking from the ground up.

**Key Principle**: Stock is always location-specific. There is no "global" stock - only aggregated views across locations.







