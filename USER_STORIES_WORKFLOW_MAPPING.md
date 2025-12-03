# User Stories & Workflow Mapping

## Enterprise-Grade User Story Analysis

### Core User Personas

1. **Warehouse Manager** - Manages inventory, stock levels, locations
2. **Purchasing Agent** - Creates POs, receives goods, manages vendors
3. **Inventory Clerk** - Performs stock adjustments, cycle counts
4. **System Administrator** - Sets up locations, configurations
5. **Finance Manager** - Tracks costs, manages accounts payable

---

## User Story Mapping

### Epic 1: Inventory Stock Management

#### Story 1.1: Initial Stock Setup
**As a** Warehouse Manager  
**I want to** add initial stock to locations without creating purchase orders  
**So that** I can set up inventory quickly during onboarding

**Acceptance Criteria**:
- Can select products from catalog
- Can specify location and quantity
- Can add lot/batch information
- Stock appears in inventory immediately
- No vendor or PO required

**Workflow**:
```
User → Inventory Overview → "Add Stock" → Select Product → Enter Quantity → Select Location → Add Lot Info → Submit
```

**Technical Requirements**:
- Direct receive mode (no orderId)
- Product selector with catalog filtering
- Location-aware stock creation
- Lot tracking support

---

#### Story 1.2: Receive from Purchase Order
**As a** Purchasing Agent  
**I want to** receive goods against a purchase order  
**So that** I can track what was ordered vs received

**Acceptance Criteria**:
- Select vendor and purchase order
- See ordered quantities
- Enter received quantities (can be partial)
- Add lot/batch information
- Stock updates automatically
- PO status updates

**Workflow**:
```
User → Purchases → Receives → "New Receive" → Select Vendor → Select PO → Review Items → Enter Quantities → Add Lots → Submit
```

**Technical Requirements**:
- PO-based receive mode (orderId required)
- Pre-populate items from PO
- Validate against ordered quantities
- Track partial receives

---

#### Story 1.3: Direct Receive (No PO)
**As a** Warehouse Manager  
**I want to** receive goods directly without a purchase order  
**So that** I can handle urgent stock additions or gifts/donations

**Acceptance Criteria**:
- No vendor or PO required
- Select products from catalog
- Enter quantities and locations
- Add lot information
- Stock updates immediately

**Workflow**:
```
User → Purchases → Receives → "New Receive" → "Direct Receive" → Select Products → Enter Quantities → Select Locations → Add Lots → Submit
```

**Technical Requirements**:
- Direct receive mode (orderId optional)
- Product selector
- Location selection
- Lot tracking

---

### Epic 2: Purchase Order Management

#### Story 2.1: Create Purchase Order
**As a** Purchasing Agent  
**I want to** create purchase orders with products I actually stock  
**So that** I can reorder items efficiently

**Acceptance Criteria**:
- See only products with stock (or option to add new)
- Select vendor
- Add items with quantities
- Set delivery dates
- Save as draft or submit

**Workflow**:
```
User → Purchases → Orders → "New Order" → Select Vendor → Add Items (from inventory) → Set Quantities → Set Dates → Submit
```

**Technical Requirements**:
- Filter products by `hasStock=true`
- Option to add new products to catalog
- Vendor selection
- Quantity and pricing

---

#### Story 2.2: View Purchase Orders
**As a** Purchasing Agent  
**I want to** see all purchase orders with their status  
**So that** I can track procurement pipeline

**Acceptance Criteria**:
- List all POs with status
- Filter by vendor, status, date
- See received vs ordered quantities
- Link to receives

---

### Epic 3: Product Catalog Management

#### Story 3.1: Create Product in Catalog
**As a** System Administrator  
**I want to** create products in the catalog  
**So that** they can be used in orders and inventory

**Acceptance Criteria**:
- Create product with basic info
- Set category, brand, manufacturer
- Configure inventory tracking
- Product appears in catalog (not inventory until stock added)

**Workflow**:
```
User → Items → "New Item" → Fill Form → Save → Product in Catalog
```

**Technical Requirements**:
- Product creation endpoint
- Catalog vs inventory distinction
- Reference data integration

---

#### Story 3.2: Add Stock to Existing Product
**As a** Warehouse Manager  
**I want to** add stock to products already in catalog  
**So that** I can replenish inventory

**Acceptance Criteria**:
- Select product from catalog
- Specify location and quantity
- Add lot information
- Stock appears in inventory

**Workflow**:
```
User → Inventory → "Add Stock" → Select Product → Enter Quantity → Select Location → Add Lots → Submit
```

---

## Workflow Patterns

### Pattern 1: Catalog → Inventory Flow

```
Product Creation (Catalog)
  ↓
Stock Addition (Inventory)
  ↓
InventoryLocation Created
```

**Use Cases**:
- Initial setup
- New product introduction
- Stock replenishment

### Pattern 2: Purchase Order → Receive Flow

```
Vendor Creation
  ↓
Purchase Order Creation
  ↓
Receive Goods (PO-based)
  ↓
InventoryLocation Updated
```

**Use Cases**:
- Formal procurement
- Vendor-managed inventory
- Recurring orders

### Pattern 3: Direct Receive Flow

```
Product Selection (Catalog)
  ↓
Direct Receive
  ↓
InventoryLocation Created/Updated
```

**Use Cases**:
- Urgent stock additions
- Donations/gifts
- Initial setup
- Stock transfers (future)

---

## Data Structure Enhancements

### Current State
- `Product` - Global catalog
- `InventoryLocation` - Location-specific stock
- `PurchaseReceive` - Supports both modes (backend)
- Frontend blocks direct receives

### Enhanced Structure

#### 1. Receive Mode Enum
```typescript
enum ReceiveMode {
  PO_BASED = 'po_based',    // From Purchase Order
  DIRECT = 'direct',        // Direct receive (no PO)
  TRANSFER = 'transfer',    // Future: Transfer between locations
  ADJUSTMENT = 'adjustment' // Future: Opening balance adjustment
}
```

#### 2. Product Selection Context
```typescript
type ProductSelectionContext = 
  | 'purchase_order'    // Show products with stock
  | 'direct_receive'    // Show all catalog products
  | 'inventory_adjust'  // Show products with stock in location
  | 'sales_order'       // Show products with available stock
```

#### 3. Unified Receive Form State
```typescript
interface ReceiveFormState {
  mode: ReceiveMode;
  vendorId?: string;        // Required for PO mode
  orderId?: string;         // Required for PO mode
  locationId: string;       // Always required
  receiveDate: string;
  items: ReceiveItem[];
  notes?: string;
}
```

---

## Implementation Strategy

### Phase 2A: Enhance Receive Form (Core)

1. **Add Mode Selection**
   - Radio buttons: "From Purchase Order" vs "Direct Receive"
   - Conditional fields based on mode
   - Clear visual distinction

2. **Product Selector Component**
   - Reusable across forms
   - Context-aware filtering
   - Search and browse
   - "Add New Product" option

3. **Unified Validation**
   - Mode-specific validation rules
   - Clear error messages
   - Prevents invalid submissions

### Phase 2B: Update Frontend Services

1. **Product Service Enhancement**
   - `getInventoryItems()` - Products with stock
   - `getCatalogItems()` - All products
   - Context-aware methods

2. **Receive Service Enhancement**
   - Support both modes
   - Proper error handling
   - Success callbacks

### Phase 2C: UI/UX Enhancements

1. **Form Layout**
   - Mode selector at top
   - Conditional sections
   - Clear visual hierarchy
   - Help text and tooltips

2. **Product Selector**
   - Searchable dropdown
   - Product cards with details
   - Stock status indicators
   - Quick add option

---

## Enterprise-Grade Considerations

### 1. Audit Trail
- Track who created receive
- Track mode (PO vs Direct)
- Track changes
- Full transaction history

### 2. Permissions
- Who can do direct receives?
- Who can receive from PO?
- Approval workflows?

### 3. Validation Rules
- Location configuration rules
- Product-location compatibility
- Stock limits
- Lot requirements

### 4. Reporting
- Direct receives vs PO receives
- Receive frequency
- Stock sources
- Vendor performance

---

## Success Metrics

1. **User Efficiency**
   - Time to add initial stock: < 2 minutes
   - Time to receive from PO: < 3 minutes
   - Time to direct receive: < 2 minutes

2. **Data Quality**
   - All receives have location
   - All receives have lot info (when required)
   - No orphaned stock

3. **System Performance**
   - Product queries: < 200ms
   - Receive creation: < 500ms
   - Stock updates: < 300ms

---

## Next Steps

1. Implement Phase 2A (Receive Form Enhancement)
2. Create ProductSelector component
3. Update frontend services
4. Add UI/UX enhancements
5. Test all workflows
6. Document changes


