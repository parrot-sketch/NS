# Multi-Location Architecture - Onboarding & Configuration Integration

## Executive Summary

This document explains how multi-location infrastructure integrates with the existing onboarding/get-started workflow and identifies all required changes to configuration and architectural features.

**Key Finding:** Location setup must happen **BEFORE** inventory setup because products and stock are location-specific.

---

## Current Onboarding Flow

### Existing Structure

```
Dashboard → Getting Started
├── 1. Configure your Inventory (/inventory/setup)
│   ├── Step 1: Reference Data (categories, units, brands, manufacturers)
│   ├── Step 2: Add Products
│   ├── Step 3: Initial Stock
│   └── Step 4: Settings
├── 2. Configure the Purchases module (/purchases/setup)
│   ├── Step 1: Add Vendors
│   ├── Step 2: Purchase Orders
│   └── Step 3: Bills
├── 3. Configure the Sales module (/sales/setup)
└── 4. Dispatch your order (/dispatch/setup)
```

### Current Onboarding Progress Tracking

```typescript
interface OnboardingProgress {
  accounts: boolean;  // Auto-configured
  inventory: {
    reference: boolean;
    products: boolean;
    stock: boolean;
    settings: boolean;
  };
  purchases: boolean;
  sales: boolean;
  dispatch: boolean;
}
```

---

## Multi-Location Integration Strategy

### 🎯 **Critical Decision: Location Setup Timing**

**Problem:** Multi-location affects EVERYTHING:
- Products need location assignment
- Stock is tracked per location
- Purchase receives specify location
- Dispatches specify location
- Inventory adjustments specify location

**Solution:** Location setup must be **FIRST** or **EARLY** in the onboarding flow.

### Option 1: Pre-Inventory Step (Recommended) ⭐

**Location setup happens BEFORE inventory setup**

```
Dashboard → Getting Started
├── 0. Configure Locations (/inventory/locations/setup) ← NEW
│   └── Create at least one location (default created automatically)
├── 1. Configure your Inventory (/inventory/setup)
│   ├── Step 1: Reference Data
│   ├── Step 2: Add Products (now with location selection)
│   ├── Step 3: Initial Stock (now per location)
│   └── Step 4: Settings
└── ... (rest of flow)
```

**Pros:**
- ✅ Logical flow: locations → products → stock
- ✅ Users understand multi-location from the start
- ✅ All subsequent steps can use location selection
- ✅ Clear separation of concerns

**Cons:**
- ⚠️ Adds one more step to onboarding
- ⚠️ Need to update Getting Started UI

### Option 2: First Step in Inventory Setup

**Location setup is Step 0 in Inventory Setup Wizard**

```
Inventory Setup Wizard
├── Step 0: Configure Locations ← NEW
├── Step 1: Reference Data
├── Step 2: Add Products
├── Step 3: Initial Stock
└── Step 4: Settings
```

**Pros:**
- ✅ Keeps location setup within inventory module
- ✅ Minimal changes to Getting Started
- ✅ Natural progression

**Cons:**
- ⚠️ Still adds a step
- ⚠️ Location setup is more foundational than inventory-specific

### Option 3: Auto-Create + Optional Configuration

**Default location auto-created, optional setup step**

```
- Default "Main Warehouse" created automatically
- Location setup is optional/advanced
- Users can add more locations later
```

**Pros:**
- ✅ No additional onboarding step
- ✅ Works immediately for single-location users
- ✅ Progressive enhancement

**Cons:**
- ⚠️ Multi-location not obvious to users
- ⚠️ Users might not realize they can add locations
- ⚠️ Less guided experience

---

## Recommended Approach: Hybrid (Option 1 + 3)

### Implementation Strategy

1. **Auto-Create Default Location** (Migration)
   - ✅ Default "Main Warehouse" created during migration
   - ✅ Existing stock migrated to default location
   - ✅ System works immediately for single-location users

2. **Add Location Setup as Step 0 in Inventory Setup**
   - ✅ Make it the first step in Inventory Setup Wizard
   - ✅ Show it as optional (can skip if default location is sufficient)
   - ✅ Guide users to add more locations if needed

3. **Update All Forms to Include Location Selection**
   - ✅ Product creation/editing
   - ✅ Purchase receive
   - ✅ Dispatch
   - ✅ Inventory adjustment

---

## Required Changes

### 1. Onboarding Progress Tracking

#### Current Structure
```typescript
interface OnboardingProgress {
  accounts: boolean;
  inventory: {
    reference: boolean;
    products: boolean;
    stock: boolean;
    settings: boolean;
  };
  purchases: boolean;
  sales: boolean;
  dispatch: boolean;
}
```

#### Updated Structure
```typescript
interface OnboardingProgress {
  accounts: boolean;
  locations: boolean;  // ← NEW
  inventory: {
    reference: boolean;
    products: boolean;
    stock: boolean;
    settings: boolean;
  };
  purchases: boolean;
  sales: boolean;
  dispatch: boolean;
}
```

**Changes Needed:**
- ✅ Add `locations` to `OnboardingProgress` interface
- ✅ Add location check in `useOnboarding` hook
- ✅ Auto-detect: at least one location exists (default counts)
- ✅ Update `GettingStarted` component to show location step

---

### 2. Inventory Setup Wizard

#### Current Steps
1. Reference Data
2. Add Products
3. Initial Stock
4. Settings

#### Updated Steps
0. **Locations** ← NEW (optional, can skip)
1. Reference Data
2. Add Products (now with location context)
3. Initial Stock (now per location)
4. Settings

**Changes Needed:**
- ✅ Add `Step0Locations` component
- ✅ Update `InventorySetupWizard` to include location step
- ✅ Make location step skippable (default location exists)
- ✅ Update step navigation logic

---

### 3. Getting Started Component

#### Current Steps
```typescript
const ONBOARDING_STEPS = [
  { id: "inventory", ... },
  { id: "purchases", ... },
  { id: "sales", ... },
  { id: "dispatch", ... },
];
```

#### Updated Steps
```typescript
const ONBOARDING_STEPS = [
  { id: "locations", ... },  // ← NEW (optional, can be hidden if default exists)
  { id: "inventory", ... },
  { id: "purchases", ... },
  { id: "sales", ... },
  { id: "dispatch", ... },
];
```

**Changes Needed:**
- ✅ Add location step to `ONBOARDING_STEPS` array
- ✅ Conditionally show (only if multiple locations needed)
- ✅ Update progress calculation
- ✅ Add location icon and description

---

### 4. Form Updates (Location Selection)

#### Forms That Need Location Selection

1. **Product Form** (`ItemForm.tsx`)
   - ✅ Add location selector for initial stock assignment
   - ✅ Show location in product details
   - ✅ Allow assigning product to multiple locations

2. **Purchase Receive Form** (`ReceiveForm.tsx`)
   - ✅ Add location selector (required)
   - ✅ Stock goes to selected location
   - ✅ Default to default location

3. **Dispatch Form** (`DispatchForm.tsx`)
   - ✅ Add location selector (required)
   - ✅ Stock comes from selected location
   - ✅ Default to default location

4. **Inventory Adjustment Form** (`InventoryAdjustmentForm.tsx`)
   - ✅ Add location selector (required)
   - ✅ Adjustment applies to selected location
   - ✅ Default to default location

5. **Initial Stock Step** (`Step3InitialStock.tsx`)
   - ✅ Show location selector
   - ✅ Allow setting stock per location
   - ✅ Default to default location

---

### 5. Service Updates

#### Services That Need Location Support

1. **Purchase Receive Service**
   - ✅ Accept `locationId` in receive creation
   - ✅ Create `InventoryLocation` record
   - ✅ Create transaction with `locationId`

2. **Dispatch Service**
   - ✅ Accept `locationId` in dispatch creation
   - ✅ Update `InventoryLocation` record
   - ✅ Create transaction with `locationId`

3. **Inventory Adjustment Service**
   - ✅ Accept `locationId` in adjustment creation
   - ✅ Update `InventoryLocation` record
   - ✅ Create transaction with `locationId`

4. **Product Service**
   - ✅ Support location assignment on creation
   - ✅ Aggregate stock across locations for `Product.stockQuantity`
   - ✅ Location-aware product queries

---

### 6. Dashboard & Views Updates

#### Views That Need Location Support

1. **Inventory List/Dashboard**
   - ✅ Show stock per location
   - ✅ Add location filter
   - ✅ Aggregate view (all locations) vs per-location view

2. **Product Details**
   - ✅ Show stock breakdown by location
   - ✅ Show location-specific pricing
   - ✅ Show location-specific min/max levels

3. **Dashboard KPIs**
   - ✅ Location-aware inventory value
   - ✅ Location-aware low stock alerts
   - ✅ Location filter for all metrics

---

### 7. Data Migration Impact

#### Migration Strategy

1. **Default Location Creation**
   - ✅ Create "Main Warehouse" (WH-001) during migration
   - ✅ Set as default location
   - ✅ Mark as active

2. **Stock Migration**
   - ✅ For each product with `stockQuantity > 0`:
     - Create `InventoryLocation` record
     - Set `quantity = Product.stockQuantity`
     - Link to default location
   - ✅ Preserve existing stock data

3. **Transaction Migration**
   - ✅ Existing transactions have `locationId = null` (backward compatible)
   - ✅ New transactions will have `locationId`
   - ✅ Optional: Backfill location for recent transactions

---

## Architectural Changes

### 1. Stock Aggregation Logic

#### Current (Single Location)
```typescript
Product.stockQuantity = direct value
```

#### Updated (Multi-Location)
```typescript
Product.stockQuantity = SUM(InventoryLocation.quantity WHERE productId = Product.id)
```

**Implementation:**
- ✅ Update product service to aggregate from `InventoryLocation`
- ✅ Cache aggregated values
- ✅ Update on every location stock change

---

### 2. Default Location Handling

#### Where Default Location is Used

1. **New Products**
   - ✅ If no location specified, assign to default location
   - ✅ Create `InventoryLocation` record automatically

2. **Purchase Receives**
   - ✅ If no location specified, use default location
   - ✅ Show default in form, allow override

3. **Dispatches**
   - ✅ If no location specified, use default location
   - ✅ Show default in form, allow override

4. **Inventory Adjustments**
   - ✅ If no location specified, use default location
   - ✅ Show default in form, allow override

**Implementation:**
- ✅ Add `getDefaultLocation()` helper
- ✅ Use in all forms as default value
- ✅ Validate location exists before operations

---

### 3. Location Context Provider

#### New Context for Location Management

```typescript
interface LocationContext {
  defaultLocation: Location | null;
  locations: Location[];
  selectedLocation: Location | null;
  setSelectedLocation: (location: Location | null) => void;
}
```

**Benefits:**
- ✅ Global location state
- ✅ Location selector component
- ✅ Default location always available
- ✅ Location filtering across app

---

## Updated Onboarding Flow

### New Flow Structure

```
┌─────────────────────────────────────────┐
│  Dashboard → Getting Started            │
└─────────────────────────────────────────┘
         │
         ├─→ 0. Configure Locations (NEW)
         │   └─→ /inventory/locations/setup
         │       ├─→ Default location auto-created
         │       ├─→ Add more locations (optional)
         │       └─→ Set default location
         │
         ├─→ 1. Configure Inventory
         │   └─→ /inventory/setup
         │       ├─→ Step 1: Reference Data
         │       ├─→ Step 2: Add Products (with location)
         │       ├─→ Step 3: Initial Stock (per location)
         │       └─→ Step 4: Settings
         │
         ├─→ 2. Configure Purchases
         │   └─→ /purchases/setup
         │       ├─→ Step 1: Vendors
         │       ├─→ Step 2: Purchase Orders
         │       └─→ Step 3: Bills
         │       └─→ (Purchase Receives now require location)
         │
         ├─→ 3. Configure Sales
         │   └─→ /sales/setup
         │       └─→ (Dispatches now require location)
         │
         └─→ 4. Dispatch Setup
             └─→ /dispatch/setup
```

---

## Implementation Plan

### Phase 1: Onboarding Integration (Week 1)

1. **Update Onboarding Progress**
   - [ ] Add `locations` to `OnboardingProgress` interface
   - [ ] Add location check in `useOnboarding` hook
   - [ ] Auto-detect location completion

2. **Create Location Setup Step**
   - [ ] Create `Step0Locations` component
   - [ ] Add to `InventorySetupWizard` as first step
   - [ ] Make it skippable if default location exists
   - [ ] Add location creation form

3. **Update Getting Started**
   - [ ] Add location step (conditionally shown)
   - [ ] Update progress calculation
   - [ ] Add location icon and description

### Phase 2: Form Integration (Week 2)

4. **Update Product Form**
   - [ ] Add location selector
   - [ ] Show location in product details
   - [ ] Handle multi-location product assignment

5. **Update Purchase Receive Form**
   - [ ] Add location selector (required)
   - [ ] Default to default location
   - [ ] Update service to use location

6. **Update Dispatch Form**
   - [ ] Add location selector (required)
   - [ ] Default to default location
   - [ ] Update service to use location

7. **Update Inventory Adjustment Form**
   - [ ] Add location selector (required)
   - [ ] Default to default location
   - [ ] Update service to use location

### Phase 3: Service Updates (Week 2-3)

8. **Update Backend Services**
   - [ ] Purchase receive service - location support
   - [ ] Dispatch service - location support
   - [ ] Inventory adjustment service - location support
   - [ ] Product service - location aggregation

9. **Update Stock Aggregation**
   - [ ] Implement location-based stock calculation
   - [ ] Update product queries to aggregate
   - [ ] Cache aggregated values

### Phase 4: View Updates (Week 3)

10. **Update Inventory Views**
    - [ ] Add location filter
    - [ ] Show stock per location
    - [ ] Location-aware low stock alerts

11. **Update Dashboard**
    - [ ] Location-aware KPIs
    - [ ] Location filter
    - [ ] Per-location metrics

---

## Configuration Changes

### 1. System Configuration

#### New Configuration Options

```typescript
interface SystemConfig {
  // Location Settings
  defaultLocationId: string | null;
  requireLocationOnReceive: boolean;
  requireLocationOnDispatch: boolean;
  allowMultiLocationProducts: boolean;
  
  // Stock Aggregation
  autoAggregateStock: boolean;
  stockAggregationCacheTTL: number; // seconds
}
```

### 2. User Preferences

#### Location-Related Preferences

```typescript
interface UserPreferences {
  defaultLocationId: string | null;  // User's preferred location
  showLocationInProductList: boolean;
  showLocationInStockView: boolean;
  locationFilter: string[];  // Preferred locations to show
}
```

---

## Backward Compatibility

### Migration Strategy

1. **Existing Data**
   - ✅ Default location auto-created
   - ✅ Existing stock migrated to default location
   - ✅ Existing transactions remain valid (locationId = null)

2. **New Operations**
   - ✅ All new operations require location
   - ✅ Forms default to default location
   - ✅ Users can't proceed without selecting location

3. **Gradual Migration**
   - ✅ System works with single location (default)
   - ✅ Users can add more locations over time
   - ✅ No breaking changes to existing workflows

---

## User Experience Flow

### New User Onboarding

1. **User registers/logs in**
   - ✅ Default "Main Warehouse" location auto-created
   - ✅ System ready to use immediately

2. **User visits Getting Started**
   - ✅ Sees "Configure Locations" step (optional)
   - ✅ Can skip if default location is sufficient
   - ✅ Can add more locations if needed

3. **User configures Inventory**
   - ✅ Step 0: Locations (optional, can skip)
   - ✅ Step 1: Reference Data
   - ✅ Step 2: Add Products
     - Location selector shown (defaults to default location)
     - Can assign to multiple locations
   - ✅ Step 3: Initial Stock
     - Stock set per location
     - Can set different stock levels per location
   - ✅ Step 4: Settings

4. **User configures Purchases**
   - ✅ Creates vendors
   - ✅ Creates purchase orders
   - ✅ Receives goods
     - **NEW:** Must select location
     - Default location pre-selected
     - Stock goes to selected location

5. **User configures Sales**
   - ✅ Creates customers
   - ✅ Creates sales orders
   - ✅ Creates dispatches
     - **NEW:** Must select location
     - Default location pre-selected
     - Stock comes from selected location

---

## Impact Summary

### ✅ What Changes

1. **Onboarding Flow**
   - Adds location setup step (optional)
   - Updates progress tracking
   - Updates Getting Started UI

2. **Forms**
   - All inventory-related forms need location selection
   - Product form needs location assignment
   - Stock management becomes location-aware

3. **Services**
   - All stock operations become location-aware
   - Stock aggregation logic changes
   - Default location handling added

4. **Views**
   - Inventory views show location
   - Filters include location
   - Dashboard becomes location-aware

### ✅ What Stays the Same

1. **Core Workflows**
   - Purchase flow: Order → Receive → Bill → Payment
   - Sales flow: Order → Invoice → Dispatch → Payment
   - Adjustment flow: Create → Approve → Update Stock

2. **User Experience**
   - Same overall flow
   - Same module structure
   - Same navigation

3. **Data Model**
   - Existing entities unchanged
   - New entities added (Location, InventoryLocation)
   - Backward compatible

---

## Implementation Priority

### 🔴 Critical (Must Do First)
1. ✅ Location setup in onboarding
2. ✅ Location selection in purchase receive
3. ✅ Location selection in dispatch
4. ✅ Location selection in inventory adjustment

### 🟠 High Priority
5. ✅ Location selection in product form
6. ✅ Stock aggregation logic
7. ✅ Location filter in inventory views

### 🟡 Medium Priority
8. ⏳ Location-aware dashboard
9. ⏳ Location preferences
10. ⏳ Location context provider

---

## Testing Checklist

### Onboarding Flow
- [ ] Default location auto-created on first login
- [ ] Location setup step appears in Getting Started
- [ ] Can skip location setup if default is sufficient
- [ ] Can add multiple locations
- [ ] Progress tracking includes locations

### Forms
- [ ] Product form shows location selector
- [ ] Purchase receive form requires location
- [ ] Dispatch form requires location
- [ ] Inventory adjustment form requires location
- [ ] All forms default to default location

### Services
- [ ] Purchase receive creates InventoryLocation record
- [ ] Dispatch updates InventoryLocation record
- [ ] Inventory adjustment updates InventoryLocation record
- [ ] Stock aggregation works correctly
- [ ] Default location handling works

### Views
- [ ] Inventory list shows location
- [ ] Location filter works
- [ ] Stock per location displays correctly
- [ ] Dashboard shows location-aware metrics

---

## Conclusion

Multi-location architecture **fundamentally changes** the onboarding flow because:

1. **Location is foundational** - Everything depends on it
2. **Must be set up early** - Before products and stock
3. **Affects all modules** - Purchases, Sales, Inventory, Dispatch
4. **Changes user workflow** - Location selection in every operation

**Recommended Approach:**
- ✅ Auto-create default location (done)
- ✅ Add location setup as Step 0 in Inventory Setup (optional)
- ✅ Update all forms to include location selection
- ✅ Update services to be location-aware
- ✅ Maintain backward compatibility

**Timeline:** 2-3 weeks for full integration

---

**Document Version:** 1.0  
**Last Updated:** 2024







