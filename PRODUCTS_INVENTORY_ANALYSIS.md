# Products & Inventory Modules - End-to-End Analysis

## Executive Summary

This document provides a comprehensive end-to-end analysis of the **Products Module** and **Inventory Module** in the Parrot application. These modules are tightly integrated and form the core of the inventory management system.

---

## 1. Architecture Overview

### 1.1 Module Structure

**Backend:**
- **Products Module** (`/backend/src/modules/product/`)
  - Full implementation with controllers, services, and DTOs
  - Supports CRUD operations, lookup, and reference data management
- **Inventory Module** (`/backend/src/modules/inventory/`)
  - Currently empty (placeholder module)
  - Inventory logic is handled through:
    - `InventoryAdjustmentModule` - Stock adjustments
    - `InventoryLocation` model - Location-aware stock tracking
    - `InventoryTransaction` model - Transaction history

**Frontend:**
- **Items Module** (`/client/src/features/items/`)
  - Main UI for product/item management
  - Uses `/products` API endpoints
- **Inventory Module** (`/client/src/features/inventory/`)
  - Inventory overview and monitoring
  - Location-aware inventory views
- **Inventory Adjustments** (`/client/src/features/inventory-adjustments/`)
  - Stock adjustment forms and lists

---

## 2. Data Model

### 2.1 Core Entities

#### Product Model
```prisma
model Product {
  id           String  @id @default(uuid())
  sku          String  @unique
  name         String
  description  String?
  
  // Identifiers
  gtin         String? @unique
  ndc          String? @unique
  udi          String? @unique
  serialNumber String?
  
  // Medical/Regulatory
  isControlledSubstance Boolean @default(false)
  deaSchedule          ControlledSubstanceSchedule?
  requiresDoubleWitness Boolean @default(false)
  
  // Legacy fields (backward compatibility)
  category     ProductCategory?
  unit         String?
  manufacturer String?
  
  // Relationships
  categoryId      String?
  brandId         String?
  manufacturerId  String?
  unitOfMeasureId String?
  
  // Financial Accounts
  salesAccountId     String?
  purchaseAccountId  String?
  inventoryAccountId String?
  
  // Pricing & Inventory
  unitPrice      Decimal
  stockQuantity  Int @default(0) // ⚠️ DEPRECATED
  trackInventory Boolean @default(true)
  minStockLevel  Int @default(0)
  maxStockLevel  Int?
  expiryDate     DateTime?
  batchNumber    String?
  status         ProductStatus @default(ACTIVE)
  
  // Relations
  inventoryLocations   InventoryLocation[]
  inventoryLots       InventoryLot[]
  transactions        InventoryTransaction[]
  adjustmentItems     InventoryAdjustmentItem[]
}
```

#### InventoryLocation Model (Location-Aware Stock)
```prisma
model InventoryLocation {
  id                String @id @default(uuid())
  productId         String
  locationId        String
  quantity          Int @default(0)
  reservedQuantity  Int @default(0)
  availableQuantity Int @default(0) // quantity - reservedQuantity
  
  // Location-specific pricing
  unitPrice Decimal?
  
  // Location-specific settings
  minStockLevel Int?
  maxStockLevel Int?
  
  // Relations
  product  Product
  location Location
  
  @@unique([productId, locationId])
}
```

#### InventoryAdjustment Model
```prisma
model InventoryAdjustment {
  id               String   @id @default(uuid())
  adjustmentNumber String   @unique
  adjustmentDate   DateTime @default(now())
  reason           String?
  notes            String?
  
  createdById String
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  
  items InventoryAdjustmentItem[]
}

model InventoryAdjustmentItem {
  id             String  @id @default(uuid())
  adjustmentId   String
  productId      String
  locationId     String  // Location-aware
  quantityBefore Int
  quantityAfter  Int
  quantityChange Int
  reason         String?
}
```

#### InventoryTransaction Model (Audit Trail)
```prisma
model InventoryTransaction {
  id            String          @id @default(uuid())
  productId     String
  locationId    String?         // Optional for backward compatibility
  type          TransactionType // INBOUND, OUTBOUND, ADJUSTMENT, etc.
  quantity      Int
  reason        String?
  referenceId   String?         // Links to Order, Adjustment, etc.
  performedById String
  createdAt     DateTime @default(now())
}
```

### 2.2 Key Relationships

```
Product
  ├── InventoryLocation[] (location-aware stock)
  ├── InventoryLot[] (batch/lot tracking)
  ├── InventoryTransaction[] (audit trail)
  ├── InventoryAdjustmentItem[] (adjustments)
  ├── Category, Brand, Manufacturer (reference data)
  ├── UnitOfMeasure (measurement units)
  └── Accounts (sales, purchase, inventory)

InventoryLocation
  ├── Product (many-to-one)
  └── Location (many-to-one)
  └── Unique constraint: (productId, locationId)

InventoryAdjustment
  └── InventoryAdjustmentItem[] (one-to-many)
      ├── Product (many-to-one)
      └── Location (many-to-one)
```

---

## 3. Backend Implementation

### 3.1 Products Module

#### Controller: `ProductController`
**Endpoints:**
- `POST /products` - Create product
- `GET /products` - List products (paginated, filtered)
- `GET /products/lookup` - Lookup by GTIN/NDC/UDI
- `GET /products/:id` - Get product details
- `PUT /products/:id` - Update product
- `DELETE /products/:id` - Delete product

**Key Features:**
- Auto-generates SKU based on category (MED-001, DEV-001, etc.)
- Validates unique identifiers (SKU, GTIN, NDC, UDI)
- Validates account types (sales=REVENUE, purchase=EXPENSE, inventory=ASSET)
- Returns `inventoryStatus` with location-aware quantities

#### Service: `ProductService`
**Key Methods:**
- `create()` - Creates product with SKU generation
- `findAll()` - Paginated listing with filters
- `findOne()` - Returns product with inventory status
- `update()` - Updates product (validates uniqueness)
- `remove()` - Deletes product
- `lookupProduct()` - Finds by identifiers
- `generateSku()` - Auto-generates category-based SKU
- `mapToProductResponse()` - Maps to DTO with inventory aggregation

**Inventory Status Calculation:**
```typescript
// Aggregates from InventoryLocation
inventoryStatus: {
  totalQuantity: number,      // Sum of all locations
  totalAvailable: number,      // Sum of available (quantity - reserved)
  totalReserved: number,       // Sum of reserved
  locations: [                 // Per-location breakdown
    {
      locationId: string,
      locationName: string,
      quantity: number,
      availableQuantity: number
    }
  ]
}
```

### 3.2 Inventory Adjustments Module

#### Controller: `InventoryAdjustmentController`
**Endpoints:**
- `POST /inventory-adjustments` - Create adjustment
- `GET /inventory-adjustments` - List adjustments
- `GET /inventory-adjustments/:id` - Get adjustment details
- `PATCH /inventory-adjustments/:id` - Update (notes/reason only)
- `DELETE /inventory-adjustments/:id` - Delete (reverses stock)

#### Service: `InventoryAdjustmentService`
**Key Features:**
- **Location-Aware**: All adjustments are location-specific
- **Validation**:
  - Validates current stock matches `quantityBefore`
  - Applies location configuration rules
  - Prevents negative stock
  - Requires approval for large adjustments (if configured)
- **Transaction Safety**: Uses Prisma transactions
- **Stock Updates**: Updates `InventoryLocation` quantities
- **Audit Trail**: Creates `InventoryTransaction` records
- **Reversal**: Deleting adjustment reverses stock changes

**Adjustment Flow:**
1. Validate products exist and are active
2. Validate locations exist and are active
3. Get current stock from `InventoryLocation`
4. Validate `quantityBefore` matches current stock
5. Apply location configuration rules
6. Validate stock operation (prevent negatives)
7. Create adjustment in transaction:
   - Create `InventoryAdjustment` record
   - Create `InventoryAdjustmentItem` records
   - Update `InventoryLocation` quantities
   - Create `InventoryTransaction` records
8. Audit log and notifications

### 3.3 Missing Inventory Module

The `InventoryModule` is currently empty. Inventory functionality is distributed:
- Stock tracking: `InventoryLocation` model
- Adjustments: `InventoryAdjustmentModule`
- Transactions: `InventoryTransaction` model
- Lots: `InventoryLot` model

**Recommendation**: Consider implementing:
- `GET /inventory` - Aggregate inventory view
- `GET /inventory/:productId/locations` - Stock by location
- `GET /inventory/low-stock` - Low stock alerts
- `GET /inventory/expired` - Expired items

---

## 4. Frontend Implementation

### 4.1 Items Module

#### Components
- **ItemsList** (`/items/page.tsx`)
  - Main product/item listing
  - Filters: category, brand, manufacturer, status
  - Views: list and grid
  - Actions: create, edit, view, delete, adjust stock
  - Shows inventory-relevant items (`trackInventory !== false`)

- **ItemForm** (`/items/[id]/edit.tsx`, `/items/new/page.tsx`)
  - Multi-section form for product creation/editing
  - Sections: Basic, Type, Physical, Identification, Sales, Purchase, Inventory, Additional
  - Supports product lookup by GTIN/NDC/UDI
  - Location-aware inventory configuration

#### Services
- **itemService** (`/services/itemService.ts`)
  - Wraps `/products` API endpoints
  - Methods: `getItems()`, `getItemById()`, `createItem()`, `updateItem()`, `deleteItem()`, `lookupProduct()`

#### Hooks
- **useItems** (`/features/items/hooks/useItems.ts`)
  - React Query hook for items
  - Manages pagination, filtering, sorting
  - Auto-fetches on mount

### 4.2 Inventory Module

#### Components
- **InventoryOverview** (`/inventory/page.tsx`)
  - Main inventory dashboard
  - Location-aware filtering
  - Shows: inventory value, product count, low stock alerts, recent adjustments
  - Displays: low stock items, sterilization activity, temperature monitoring
  - Inventory table with location-scoped quantities

- **InventoryList** (`/features/inventory/components/InventoryList.tsx`)
  - Currently placeholder (empty)

- **InventorySetupWizard** (`/features/inventory/components/InventorySetupWizard.tsx`)
  - Onboarding wizard for inventory setup

#### Services
- **inventoryAdjustmentService** (`/services/inventoryAdjustmentService.ts`)
  - Wraps `/inventory-adjustments` API
  - Methods: `getAdjustments()`, `getAdjustment()`, `createAdjustment()`, `updateAdjustment()`, `deleteAdjustment()`

### 4.3 Inventory Adjustments Module

#### Components
- **InventoryAdjustmentForm** (`/inventory/adjustments/new/page.tsx`)
  - Form for creating/editing adjustments
  - Location-aware: requires location selection
  - Multi-item support
  - Auto-populates current stock from `InventoryLocation`
  - Validates quantity changes
  - Shows quantity change (increase/decrease)

- **InventoryAdjustmentsList** (`/inventory/adjustments/page.tsx`)
  - Lists all adjustments
  - Filters: product, date range, search
  - Shows adjustment number, date, reason, items

#### Hooks
- **useInventoryAdjustments** (`/features/inventory-adjustments/hooks/useInventoryAdjustments.ts`)
  - React Query hooks for adjustments
  - `useInventoryAdjustment()`, `useCreateInventoryAdjustment()`, `useUpdateInventoryAdjustment()`

---

## 5. Data Flow

### 5.1 Product Creation Flow

```
User fills ItemForm
  ↓
itemService.createItem()
  ↓
POST /products
  ↓
ProductService.create()
  ├── Generate SKU (if not provided)
  ├── Validate uniqueness (SKU, GTIN, NDC, UDI)
  ├── Validate accounts
  └── Create Product record
  ↓
Returns ProductResponseDto with inventoryStatus: null
```

### 5.2 Stock Adjustment Flow

```
User creates InventoryAdjustmentForm
  ├── Selects location
  ├── Selects product
  ├── System fetches current stock from InventoryLocation
  └── User enters quantityAfter
  ↓
inventoryAdjustmentService.createAdjustment()
  ↓
POST /inventory-adjustments
  ↓
InventoryAdjustmentService.create()
  ├── Validate products & locations
  ├── Get current stock from InventoryLocation
  ├── Validate quantityBefore matches current stock
  ├── Apply location configuration rules
  ├── Validate stock operation
  └── Transaction:
      ├── Create InventoryAdjustment
      ├── Create InventoryAdjustmentItem[]
      ├── Update InventoryLocation (quantity, availableQuantity)
      └── Create InventoryTransaction[]
  ↓
Returns InventoryAdjustmentResponseDto
  ↓
Frontend invalidates queries
  ↓
Product inventoryStatus updates automatically
```

### 5.3 Product Listing Flow

```
User views ItemsList
  ↓
useItems hook fetches
  ↓
GET /products?limit=20&page=1&...
  ↓
ProductService.findAll()
  ├── Query products with filters
  ├── Include: brand, manufacturer, category, unitOfMeasure, accounts
  ├── Include: inventoryLocations (with location details)
  └── Map to ProductResponseDto
      └── Calculate inventoryStatus from inventoryLocations
  ↓
Returns ProductListResponseDto
  ↓
Frontend filters to inventory items (trackInventory !== false)
  ↓
Displays in DataTable
```

### 5.4 Inventory Overview Flow

```
User views InventoryOverview
  ├── Selects location (optional)
  └── useItems fetches all products
  ↓
Filters to inventory items:
  ├── trackInventory !== false
  └── totalQuantity > 0
  ↓
For each item:
  ├── If location selected: use location-specific quantity
  └── Else: use totalQuantity from inventoryStatus
  ↓
Displays:
  ├── Header stats (value, products, low stock, adjustments)
  ├── Low stock alerts
  ├── Sterilization activity
  ├── Temperature monitoring
  └── Inventory table
```

---

## 6. Key Features

### 6.1 Location-Aware Inventory

- **Multi-Location Support**: Each product can have stock in multiple locations
- **Location-Specific Quantities**: `InventoryLocation` tracks quantity per product-location
- **Location-Specific Pricing**: Optional `unitPrice` per location
- **Location-Specific Settings**: Optional `minStockLevel` and `maxStockLevel` per location
- **Aggregation**: Product `inventoryStatus` aggregates across all locations

### 6.2 Stock Tracking

- **Reserved Quantity**: Tracks reserved stock (e.g., for orders)
- **Available Quantity**: Calculated as `quantity - reservedQuantity`
- **Transaction History**: `InventoryTransaction` records all stock movements
- **Audit Trail**: All adjustments create transaction records

### 6.3 Product Identifiers

- **SKU**: Auto-generated or manual (unique)
- **GTIN**: Global Trade Item Number (unique)
- **NDC**: National Drug Code (unique)
- **UDI**: Unique Device Identifier (unique)
- **Serial Number**: For serialized items
- **Lookup**: `/products/lookup` endpoint supports identifier search

### 6.4 Medical/Regulatory Features

- **Controlled Substances**: `isControlledSubstance`, `deaSchedule`
- **Double Witness**: `requiresDoubleWitness` for controlled substances
- **Expiry Tracking**: `expiryDate` at product and lot level
- **Batch/Lot Tracking**: `InventoryLot` model for batch management
- **Sterilization**: `SterilizationEvent` tracking

### 6.5 Financial Integration

- **Chart of Accounts**: Products linked to accounts
  - `salesAccountId` → REVENUE account
  - `purchaseAccountId` → EXPENSE account
  - `inventoryAccountId` → ASSET account
- **Validation**: Service validates account types

---

## 7. Current State & Gaps

### 7.1 Implemented ✅

- Product CRUD operations
- Product lookup by identifiers
- Location-aware inventory tracking
- Inventory adjustments (location-aware)
- Stock reservation system
- Transaction audit trail
- Reference data (categories, brands, manufacturers, units)
- Financial account integration
- Medical/regulatory fields

### 7.2 Partially Implemented ⚠️

- **Inventory Module**: Empty placeholder
  - Inventory logic exists but not centralized
  - No dedicated inventory endpoints
  - Aggregation happens in ProductService

- **Stock Quantity Field**: Deprecated but still used
  - `Product.stockQuantity` marked as deprecated
  - Frontend still references it as fallback
  - Should migrate fully to `InventoryLocation`

### 7.3 Missing Features ❌

- **Inventory Transfers**: No transfer between locations
- **Inventory Reports**: No dedicated reporting endpoints
- **Stock Replenishment**: No automatic reorder suggestions
- **Bulk Operations**: Limited bulk update/delete
- **Inventory Valuation**: No cost basis tracking
- **FIFO/LIFO**: No costing method implementation
- **Inventory Reconciliation**: No reconciliation workflow

---

## 8. Recommendations

### 8.1 Immediate Improvements

1. **Implement Inventory Module**
   - Create `InventoryController` with aggregate endpoints
   - `GET /inventory` - System-wide inventory summary
   - `GET /inventory/:productId/locations` - Stock by location
   - `GET /inventory/low-stock` - Low stock alerts
   - `GET /inventory/expired` - Expired items

2. **Remove Deprecated Fields**
   - Migrate all `stockQuantity` references to `InventoryLocation`
   - Remove `Product.stockQuantity` from schema
   - Update frontend to use `inventoryStatus` exclusively

3. **Add Inventory Transfers**
   - `POST /inventory/transfers` - Transfer between locations
   - Create `InventoryTransfer` model
   - Update `InventoryLocation` in transaction

### 8.2 Medium-Term Enhancements

1. **Inventory Valuation**
   - Track cost basis per lot
   - Calculate inventory value
   - Support FIFO/LIFO costing

2. **Automated Reordering**
   - Reorder point calculations
   - Reorder quantity suggestions
   - Integration with purchase orders

3. **Inventory Reports**
   - Stock movement reports
   - Valuation reports
   - Expiry reports
   - Location comparison reports

### 8.3 Long-Term Features

1. **Advanced Lot Tracking**
   - Lot expiration alerts
   - Lot-based costing
   - Lot serialization

2. **Inventory Optimization**
   - ABC analysis
   - Slow-moving items
   - Dead stock identification

3. **Integration Enhancements**
   - Barcode scanning integration
   - Mobile inventory management
   - Real-time stock updates

---

## 9. API Endpoints Summary

### Products
- `POST /products` - Create product
- `GET /products` - List products (paginated, filtered)
- `GET /products/lookup` - Lookup by identifiers
- `GET /products/:id` - Get product details
- `PUT /products/:id` - Update product
- `DELETE /products/:id` - Delete product

### Inventory Adjustments
- `POST /inventory-adjustments` - Create adjustment
- `GET /inventory-adjustments` - List adjustments
- `GET /inventory-adjustments/:id` - Get adjustment details
- `PATCH /inventory-adjustments/:id` - Update adjustment
- `DELETE /inventory-adjustments/:id` - Delete adjustment (reverses stock)

### Missing Inventory Endpoints
- `GET /inventory` - System-wide inventory summary
- `GET /inventory/:productId/locations` - Stock by location
- `GET /inventory/low-stock` - Low stock alerts
- `GET /inventory/expired` - Expired items
- `POST /inventory/transfers` - Transfer between locations

---

## 10. Frontend Routes

### Items
- `/items` - Items list
- `/items/new` - Create new item
- `/items/[id]` - View item details
- `/items/[id]/edit` - Edit item

### Inventory
- `/inventory` - Inventory overview
- `/inventory/adjustments` - Adjustments list
- `/inventory/adjustments/new` - Create adjustment
- `/inventory/adjustments/[id]` - View adjustment
- `/inventory/locations` - Location management

---

## 11. Testing Considerations

### Backend
- Product creation with SKU generation
- Product uniqueness validation
- Inventory adjustment validation
- Stock update transactions
- Location-aware queries
- Account type validation

### Frontend
- Item form validation
- Inventory adjustment form
- Location filtering
- Stock quantity display
- Low stock alerts
- Inventory overview dashboard

---

## 12. Conclusion

The Products and Inventory modules form a solid foundation for inventory management with:
- ✅ Location-aware stock tracking
- ✅ Comprehensive product management
- ✅ Audit trail and transaction history
- ✅ Medical/regulatory compliance features
- ✅ Financial account integration

**Key Strengths:**
- Well-structured data model
- Location-aware architecture
- Transaction safety
- Comprehensive validation

**Areas for Improvement:**
- Centralize inventory logic in InventoryModule
- Remove deprecated `stockQuantity` field
- Add inventory transfer functionality
- Implement inventory reporting endpoints

The system is production-ready for basic inventory management but would benefit from the recommended enhancements for enterprise-scale operations.


