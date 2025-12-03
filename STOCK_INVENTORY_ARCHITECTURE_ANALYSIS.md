# 🏗️ Stock/Inventory Architecture - Critical Analysis

## Executive Summary

**Current State:** Stock operations are **scattered across 6+ modules** with no centralized abstraction. The `InventoryModule` exists but is **completely empty** (just a shell).

**Critical Issue:** Direct Prisma access to `InventoryLocation` table is duplicated across multiple services, leading to:
- Code duplication
- Inconsistent logic
- Hard-to-maintain codebase
- No single source of truth for stock operations

**Recommendation:** Create a **StockService** abstraction layer that centralizes all stock operations and integrates cleanly with the location management layer.

---

## 📊 Current Architecture Analysis

### 1. **Inventory Module Status** ❌

```
backend/src/modules/inventory/
├── application/
│   ├── services/        # EMPTY
│   └── use-cases/        # EMPTY
├── domain/              # EMPTY
├── infrastructure/       # EMPTY
└── inventory.module.ts  # EMPTY SHELL
```

**Problem:** Module structure exists but has **zero implementation**. This is a critical architectural gap.

---

### 2. **Stock Operations Scattered Across Modules** ⚠️

Stock operations are directly embedded in:

| Module | Service | Stock Operations | Lines of Stock Logic |
|--------|---------|------------------|---------------------|
| **Product** | `ProductService` | Product edit stock updates | ~50 lines |
| **Purchase Receive** | `PurchaseReceiveService` | Receiving stock, lot creation | ~250 lines |
| **Dispatch** | `DispatchService` | Dispatching stock, lot selection | ~180 lines |
| **Sales Order** | `SalesOrderService` | Reserve/release stock | ~60 lines |
| **Inventory Adjustment** | `InventoryAdjustmentService` | Adjusting stock | ~40 lines |
| **Location Transfer** | `TransferExecutionService` | Transferring stock | ~200 lines |

**Total:** ~780 lines of **duplicated stock logic** across 6 modules.

---

### 3. **Code Duplication Patterns** 🔄

#### Pattern 1: InventoryLocation Upsert (Repeated 6+ times)

```typescript
// Pattern found in: PurchaseReceive, ProductService, InventoryAdjustment, etc.
await this.prisma.inventoryLocation.upsert({
  where: {
    productId_locationId: {
      productId: item.productId,
      locationId: item.locationId,
    },
  },
  create: {
    productId: item.productId,
    locationId: item.locationId,
    quantity: item.quantity,
    availableQuantity: item.quantity,
    reservedQuantity: 0,
  },
  update: {
    quantity: { increment: item.quantity },
    availableQuantity: { increment: item.quantity },
  },
});
```

#### Pattern 2: Available Quantity Calculation (Inconsistent)

```typescript
// Pattern 1: Direct calculation (InventoryAdjustment)
availableQuantity: item.quantityAfter - reservedQty

// Pattern 2: Increment/decrement (Dispatch, SalesOrder)
availableQuantity: { increment: item.quantity }
availableQuantity: { decrement: item.quantity }

// Pattern 3: Direct assignment (ProductService)
availableQuantity: dto.stockQuantity
```

**Problem:** No consistent formula. `availableQuantity = quantity - reservedQuantity` should be **enforced** by a service.

#### Pattern 3: Inventory Transaction Creation (Repeated 6+ times)

```typescript
// Pattern found everywhere
await this.prisma.inventoryTransaction.create({
  data: {
    productId: item.productId,
    locationId: item.locationId,
    type: TransactionType.INBOUND | TransactionType.OUTBOUND,
    quantity: item.quantity,
    reason: '...',
    referenceId: referenceId,
    performedById: userId,
  },
});
```

---

### 4. **Stock vs Inventory - Terminology** 📝

**Current System Understanding:**

- **Inventory** = The system/module that manages stock
- **Stock** = The actual quantities of products at locations
- **InventoryLocation** = Stock record for a product at a specific location

**Relationship:**
```
Product (catalog item)
  └── InventoryLocation (stock at location)
      ├── quantity (total physical stock)
      ├── reservedQuantity (reserved for orders)
      └── availableQuantity (quantity - reservedQuantity)
```

**Location Integration:**
- ✅ Locations are well-integrated (locationId in InventoryLocation)
- ✅ Location-scoped queries work (dashboard, inventory overview)
- ❌ Stock operations are NOT abstracted (direct Prisma access)
- ❌ No StockService to enforce location-aware stock rules

---

### 5. **Current Stock Operation Flows** 🔄

#### Flow 1: Receive Stock (Purchase Receive)
```
PurchaseReceiveService.updateInventory()
  ├→ Validate location configuration
  ├→ Create/update lots
  ├→ Upsert InventoryLocation (direct Prisma)
  └→ Create InventoryTransaction (direct Prisma)
```

#### Flow 2: Dispatch Stock
```
DispatchService.updateInventoryForDispatch()
  ├→ Validate location configuration
  ├→ Select lots (FEFO)
  ├→ Update lot quantities
  ├→ Update InventoryLocation (direct Prisma)
  └→ Create InventoryTransaction (direct Prisma)
```

#### Flow 3: Reserve Stock (Sales Order)
```
SalesOrderService.reserveStockForOrder()
  ├→ Update InventoryLocation (direct Prisma)
  │   ├→ reservedQuantity: increment
  │   └→ availableQuantity: decrement
```

#### Flow 4: Adjust Stock
```
InventoryAdjustmentService.create()
  ├→ Calculate quantityChange
  ├→ Get current reservedQuantity
  ├→ Upsert InventoryLocation (direct Prisma)
  │   └→ availableQuantity: quantityAfter - reservedQty
  └→ Create InventoryTransaction (direct Prisma)
```

#### Flow 5: Transfer Stock (Location Transfer)
```
TransferExecutionService.ship()
  ├→ Decrease source location stock
  └→ Create outbound transaction

TransferExecutionService.receive()
  ├→ Increase destination location stock
  └→ Create inbound transaction
```

**Problem:** Each flow has its own logic, validation, and Prisma access. No centralization.

---

## 🎯 Proposed Solution: StockService Abstraction

### Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│                    Application Layer                    │
├─────────────────────────────────────────────────────────┤
│  ProductService  │  PurchaseReceive  │  DispatchService  │
│  SalesOrder      │  InventoryAdj   │  LocationTransfer │
└──────────┬──────────────────────────────────────────────┘
           │
           │ Uses StockService (abstraction)
           │
┌──────────▼──────────────────────────────────────────────┐
│              StockService (New Module)                   │
│  ┌──────────────────────────────────────────────────┐  │
│  │  StockOperationService                           │  │
│  │  - increaseStock()                               │  │
│  │  - decreaseStock()                               │  │
│  │  - reserveStock()                                │  │
│  │  - releaseReservation()                           │  │
│  │  - adjustStock()                                 │  │
│  └──────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────┐  │
│  │  StockQueryService                                │  │
│  │  - getStockAtLocation()                           │  │
│  │  - getAvailableStock()                            │  │
│  │  - getReservedStock()                             │  │
│  │  - listStockByLocation()                          │  │
│  └──────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────┐  │
│  │  StockValidationService                           │  │
│  │  - validateStockAvailability()                    │  │
│  │  - validateStockOperation()                      │  │
│  └──────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────┐  │
│  │  StockTransactionService                         │  │
│  │  - createTransaction()                            │  │
│  │  - getTransactionHistory()                       │  │
│  └──────────────────────────────────────────────────┘  │
└──────────┬──────────────────────────────────────────────┘
           │
           │ Uses LocationConfigurationRulesService
           │
┌──────────▼──────────────────────────────────────────────┐
│         LocationConfigurationRulesService                │
│  - validateStockOperation()                              │
│  - applyLocationRules()                                  │
└──────────────────────────────────────────────────────────┘
```

---

### StockService Interface Design

```typescript
@Injectable()
export class StockOperationService {
  /**
   * Increase stock at a location (receive, adjustment, transfer receive)
   */
  async increaseStock(
    productId: string,
    locationId: string,
    quantity: number,
    options: {
      userId: string;
      reason: string;
      referenceId?: string;
      referenceType?: string;
      unitCost?: number;
      lots?: Array<{ lotNumber: string; quantity: number; ... }>;
    }
  ): Promise<StockOperationResult>;

  /**
   * Decrease stock at a location (dispatch, adjustment, transfer ship)
   */
  async decreaseStock(
    productId: string,
    locationId: string,
    quantity: number,
    options: {
      userId: string;
      reason: string;
      referenceId?: string;
      referenceType?: string;
      lotSelection?: 'FEFO' | 'FIFO' | 'LIFO' | 'MANUAL';
      lotItems?: Array<{ lotId: string; quantity: number }>;
    }
  ): Promise<StockOperationResult>;

  /**
   * Reserve stock (for sales orders)
   */
  async reserveStock(
    productId: string,
    locationId: string,
    quantity: number,
    options: {
      userId: string;
      reason: string;
      referenceId: string;
    }
  ): Promise<void>;

  /**
   * Release reservation (cancel order)
   */
  async releaseReservation(
    productId: string,
    locationId: string,
    quantity: number,
    options: {
      userId: string;
      reason: string;
      referenceId: string;
    }
  ): Promise<void>;

  /**
   * Adjust stock to a specific quantity
   */
  async adjustStock(
    productId: string,
    locationId: string,
    targetQuantity: number,
    options: {
      userId: string;
      reason: string;
      referenceId?: string;
    }
  ): Promise<StockOperationResult>;
}
```

---

### Benefits of StockService Abstraction

#### 1. **Single Source of Truth** ✅
- All stock operations go through one service
- Consistent logic across all modules
- Easy to enforce business rules

#### 2. **Location Integration** ✅
- Location-aware by design
- Integrates with LocationConfigurationRulesService
- Enforces location-specific rules (negative stock, approval, etc.)

#### 3. **Code Reduction** ✅
- **Before:** ~780 lines duplicated across 6 modules
- **After:** ~400 lines in StockService + ~100 lines per module (calls)
- **Savings:** ~280 lines + better maintainability

#### 4. **Consistent Available Quantity** ✅
```typescript
// Enforced by StockService
availableQuantity = quantity - reservedQuantity
```
- Always calculated correctly
- No manual calculations in each module

#### 5. **Transaction Management** ✅
- All stock operations create transactions automatically
- Consistent audit trail
- No forgotten transaction creation

#### 6. **Validation Centralization** ✅
- Stock availability checks
- Location configuration rules
- Negative stock validation
- All in one place

---

## 🔄 Migration Plan

### Phase 1: Create StockService (Week 1)
1. ✅ Create `StockOperationService`
2. ✅ Create `StockQueryService`
3. ✅ Create `StockValidationService`
4. ✅ Create `StockTransactionService`
5. ✅ Integrate with `LocationConfigurationRulesService`

### Phase 2: Migrate Modules (Week 2-3)
1. **PurchaseReceiveService** → Use `StockService.increaseStock()`
2. **DispatchService** → Use `StockService.decreaseStock()`
3. **SalesOrderService** → Use `StockService.reserveStock()` / `releaseReservation()`
4. **InventoryAdjustmentService** → Use `StockService.adjustStock()`
5. **ProductService** → Use `StockService.adjustStock()` (for product edit)
6. **LocationTransferService** → Use `StockService.increaseStock()` / `decreaseStock()`

### Phase 3: Testing & Validation (Week 4)
1. Unit tests for StockService
2. Integration tests for each migrated module
3. End-to-end workflow tests
4. Performance testing

---

## 📋 Implementation Checklist

### StockService Module Structure
```
inventory/
├── application/
│   ├── services/
│   │   ├── stock-operation.service.ts      # Core operations
│   │   ├── stock-query.service.ts           # Queries
│   │   ├── stock-validation.service.ts      # Validation
│   │   └── stock-transaction.service.ts      # Transactions
│   └── use-cases/
│       ├── increase-stock.use-case.ts
│       ├── decrease-stock.use-case.ts
│       ├── reserve-stock.use-case.ts
│       └── adjust-stock.use-case.ts
├── domain/
│   ├── entities/
│   │   └── stock-operation.entity.ts
│   └── value-objects/
│       └── stock-quantity.vo.ts
└── inventory.module.ts
```

### Dependencies
- ✅ `LocationConfigurationModule` (for rules)
- ✅ `InventoryCostingModule` (for costing)
- ✅ `PrismaService` (for data access)

---

## 🎯 Critical Integration Points

### 1. Location Configuration Rules
```typescript
// StockService must integrate with LocationConfigurationRulesService
const validation = await this.configRules.validateStockOperation(
  locationId,
  productId,
  quantityChange,
  operationType
);
```

### 2. Costing Integration
```typescript
// For weighted average cost updates
if (product.costingMethod === 'WEIGHTED_AVERAGE') {
  await this.costingService.updateAverageCost(...);
}
```

### 3. Lot Management
```typescript
// StockService should handle lot operations
- Create lots on receive
- Select lots on dispatch (FEFO/FIFO/LIFO)
- Update lot quantities
```

---

## ⚠️ Risks & Considerations

### Risk 1: Breaking Changes
**Mitigation:** Implement StockService alongside existing code, migrate gradually

### Risk 2: Performance
**Mitigation:** Use transactions efficiently, batch operations where possible

### Risk 3: Complex Lot Logic
**Mitigation:** Keep lot operations in StockService, but allow modules to specify lot selection strategy

---

## 📊 Success Metrics

1. **Code Reduction:** 30%+ reduction in stock-related code
2. **Consistency:** 100% of stock operations go through StockService
3. **Test Coverage:** 90%+ coverage for StockService
4. **Performance:** No degradation in stock operation performance
5. **Maintainability:** Single place to update stock logic

---

## 🚀 Next Steps

1. **Review this analysis** with the team
2. **Approve StockService design**
3. **Start Phase 1 implementation**
4. **Create detailed StockService interface**
5. **Begin migration of first module (PurchaseReceive)**

---

**Status:** ⚠️ **Critical Architectural Gap Identified**  
**Priority:** 🔴 **High** - Blocks scalability and maintainability  
**Effort:** 🟡 **Medium** - 3-4 weeks for full migration









