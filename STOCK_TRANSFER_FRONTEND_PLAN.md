# 📦 Stock Transfer Frontend Integration Plan

## Analysis: Ideal Trigger Points

### ✅ **Inventory Overview Page** (`/inventory`) - **PRIMARY TRIGGER POINT**

**Why it's ideal:**
- Already has action buttons: "New Item" and "Inventory Adjustment"
- Has location filtering (perfect for selecting source/destination)
- Shows inventory items that can be transferred
- Users are already in the inventory context
- Follows existing UX patterns

**Implementation:**
- Add "New Transfer" button alongside "Inventory Adjustment"
- Button should navigate to `/inventory/transfers/new`
- Can pre-populate source location from current filter

### ✅ **Inventory Adjustments Page** - **SECONDARY OPTION**

**Why it's useful:**
- Related workflow (both are inventory operations)
- Could add a link/button there
- But not the primary entry point

### ✅ **Dedicated Transfers Section** - **MAIN WORKSPACE**

**Structure:**
```
/inventory/transfers          → List all transfers
/inventory/transfers/new       → Create new transfer
/inventory/transfers/[id]      → View transfer details & manage workflow
```

---

## Implementation Strategy

### Phase 1: Core Infrastructure (Current)

1. **API Service** (`locationTransferService.ts`)
   - Follow `inventoryAdjustmentService.ts` pattern
   - Methods: list, get, create, approve, reject, ship, receive, cancel

2. **React Query Hooks** (`useTransfers.ts`)
   - Follow `useInventoryAdjustments.ts` pattern
   - Hooks: useTransfers, useTransfer, useCreateTransfer, etc.

3. **Feature Structure**
   ```
   features/inventory-transfers/
   ├── components/
   │   ├── TransfersList.tsx
   │   ├── TransferForm.tsx
   │   └── TransferDetail.tsx
   └── hooks/
       └── useTransfers.ts
   ```

### Phase 2: Pages & Navigation

1. **Create Pages**
   - `/inventory/transfers/page.tsx` (list)
   - `/inventory/transfers/new/page.tsx` (create)
   - `/inventory/transfers/[id]/page.tsx` (detail)

2. **Update Inventory Overview**
   - Add "New Transfer" action button
   - Pre-populate source location from filter

3. **Navigation Updates**
   - Add to sidebar navigation
   - Update breadcrumbs

### Phase 3: Components

1. **TransfersList** - Following `InventoryAdjustmentsList` pattern
2. **TransferForm** - Multi-step form with:
   - Source/Destination selection
   - Product selection with stock validation
   - Lot selection (if applicable)
   - Approval settings
   - Tracking info
3. **TransferDetail** - Workflow management:
   - View transfer details
   - Approve/Reject (if pending)
   - Ship transfer
   - Receive transfer
   - Status badges

---

## Integration Points

### 1. Inventory Overview Integration

**Location:** `src/features/inventory/components/InventoryOverview.tsx`

**Change:**
```tsx
const actions: ActionButton[] = useMemo(() => [
  {
    label: "New Item",
    onClick: () => router.push("/items/new"),
    variant: "primary",
    icon: isClient ? Plus : undefined,
  },
  {
    label: "Inventory Adjustment",
    onClick: () =>
      router.push("/inventory/adjustments/new?returnTo=/inventory"),
    variant: "outline",
    icon: isClient ? Scale : undefined,
  },
  {
    label: "New Transfer",  // ← NEW
    onClick: () =>
      router.push(`/inventory/transfers/new?sourceLocationId=${selectedLocationId || ''}&returnTo=/inventory`),
    variant: "outline",
    icon: isClient ? ArrowRightLeft : undefined,
  },
], [router, isClient, selectedLocationId]);
```

### 2. Navigation Structure Update

**Location:** Sidebar navigation component

**Add:**
```
/inventory
├── /inventory/adjustments
├── /inventory/transfers  ← NEW
└── /inventory/locations
```

---

## Component Patterns to Follow

### TransfersList Component
- Follow `InventoryAdjustmentsList.tsx` structure
- Columns: Transfer #, Date, Source, Destination, Status, Items, Actions
- Status badges with colors
- Filter by status, location, date range
- Search by transfer number

### TransferForm Component
- Follow `InventoryAdjustmentForm.tsx` structure
- Multi-section form:
  1. Source/Destination selection
  2. Items selection with stock validation
  3. Lot selection (if product has lots)
  4. Approval & tracking info
- Real-time stock availability check
- Validation before submission

### TransferDetail Component
- Show full transfer details
- Status workflow visualization
- Action buttons based on status:
  - PENDING: Approve/Reject (if requires approval)
  - APPROVED: Ship
  - SHIPPED/IN_TRANSIT: Receive
- Item list with lot details
- Timeline/audit trail

---

## Status Workflow UI

```
PENDING → [Approve] [Reject]
   ↓
APPROVED → [Ship]
   ↓
SHIPPED → [Receive]
   ↓
RECEIVED ✓
```

**Status Badge Colors:**
- PENDING: Yellow/Warning
- APPROVED: Blue/Info
- SHIPPED: Purple
- IN_TRANSIT: Orange
- RECEIVED: Green/Success
- REJECTED: Red/Error
- CANCELLED: Gray

---

## Key Features to Implement

1. **Stock Validation**
   - Check available stock at source before allowing transfer
   - Show stock levels in product selector
   - Prevent transfer if insufficient stock

2. **Lot Selection**
   - If product has lots, show lot selector
   - Display lot numbers, expiry dates, quantities
   - FEFO (First Expiry First Out) suggestion

3. **Approval Workflow**
   - Show if approval is required
   - Display approver information
   - Approval/rejection UI

4. **Partial Receipts**
   - Allow partial receiving
   - Track received vs requested quantities
   - Update status to PARTIAL if incomplete

5. **Location Context**
   - Pre-fill source location from inventory overview filter
   - Show location-specific stock levels
   - Filter transfers by location

---

## Testing Checklist

- [ ] Create transfer with sufficient stock
- [ ] Create transfer with insufficient stock (should show error)
- [ ] Create transfer with lot selection
- [ ] Approve transfer
- [ ] Reject transfer
- [ ] Ship transfer (verify stock decreases at source)
- [ ] Receive transfer (verify stock increases at destination)
- [ ] Partial receive
- [ ] Cancel transfer
- [ ] Filter transfers by status/location
- [ ] Search transfers
- [ ] Navigation from inventory overview
- [ ] Pre-populate source location from filter

---

## File Structure

```
client/src/
├── app/inventory/transfers/
│   ├── page.tsx                    # List page
│   ├── new/page.tsx                # Create page
│   └── [id]/page.tsx               # Detail page
├── features/inventory-transfers/
│   ├── components/
│   │   ├── TransfersList.tsx
│   │   ├── TransferForm.tsx
│   │   └── TransferDetail.tsx
│   └── hooks/
│       └── useTransfers.ts
└── services/
    └── locationTransferService.ts
```

---

*Ready to implement following existing patterns!*

