# Complete Workflow Location Integration Plan

## 📊 Current Status Summary

### ✅ Completed
1. **Purchase Receive** - Location-aware with configuration rules
2. **Inventory Adjustment** - Location-aware with configuration rules
3. **Location Configuration System** - Fully implemented

### ⏳ In Progress / Pending
1. **Dispatch** - Needs location support and inventory updates
2. **Sales Order** - Needs location support for fulfillment
3. **Bill** - Needs location tracking (for reporting)
4. **Invoice** - Needs location tracking (for reporting)
5. **Expense Tracking** - Module doesn't exist yet

---

## 🎯 Implementation Plan

### Priority 1: Dispatch Service (High - Updates Inventory)

**Current State:**
- Dispatch creates dispatch records but **DOES NOT update inventory**
- No location support
- No configuration rules applied

**What's Needed:**
1. Add `sourceLocationId` to Dispatch model and DTOs
2. Add `locationId` to DispatchItem (for per-item location support)
3. Update inventory when dispatch status changes to SHIPPED
4. Apply location configuration rules:
   - Negative stock prevention
   - Access code validation
   - Stock availability check
5. Create inventory transactions (OUTBOUND) with location

**Implementation Steps:**
```typescript
// 1. Update Dispatch model
model Dispatch {
  sourceLocationId String? // Where items are being dispatched from
  // ...
}

// 2. Update DispatchItem model
model DispatchItem {
  locationId String? // Per-item location (if different from source)
  // ...
}

// 3. Update inventory when status = SHIPPED
- Check stock availability in location
- Apply negative stock prevention
- Deduct from InventoryLocation
- Create InventoryTransaction (OUTBOUND)
```

---

### Priority 2: Expense Tracking Module (High - New Feature)

**Current State:**
- No expense tracking module exists
- Expense accounts exist in Account setup
- No CRUD operations for expenses

**What's Needed:**
1. Create Expense model with location support
2. Create Expense module (service, controller, DTOs)
3. Link to Account model (expense accounts)
4. Link to Location model (for location-based tracking)
5. Link to Vendor/Supplier (optional)
6. Link to Bill (optional)
7. Apply location configuration rules where applicable

**Expense Model Design:**
```prisma
model Expense {
  id              String          @id @default(uuid())
  expenseNumber   String          @unique
  locationId      String?         // For location-based expenses
  accountId       String          // Expense account
  category        ExpenseCategory
  amount          Decimal         @db.Decimal(10, 2)
  expenseDate     DateTime
  description     String?
  vendorId        String?         // Optional vendor
  billId          String?         // Optional link to bill
  status          ExpenseStatus   @default(PENDING)
  approvedById    String?         // If approval required
  // ... other fields
}
```

---

### Priority 3: Bill & Invoice Location Tracking (Medium - Reporting)

**Current State:**
- Bills and Invoices don't have location fields
- They don't update inventory (so no config rules needed)
- But location tracking would be useful for reporting

**What's Needed:**
1. Add `locationId` (optional) to Bill model
2. Add `locationId` (optional) to Invoice model
3. Update DTOs to include locationId
4. Update services to include location in responses
5. Add location filter to queries

**Note**: These don't need configuration rules since they don't touch inventory, but location tracking enables:
- Location-based financial reporting
- Multi-location accounting
- Cost allocation by location

---

### Priority 4: Sales Order Location Support (Medium)

**Current State:**
- Sales Orders don't have location support
- No location-aware fulfillment

**What's Needed:**
1. Add `fulfillmentLocationId` to SalesOrder model
2. Add location support to SalesOrder items
3. Check stock availability by location when creating orders
4. Apply location configuration rules for stock checks

---

## 🔄 Workflow Integration

### Purchase Workflow (✅ Complete):
```
Order → Bill → Purchase Receive → Inventory Update
                ✅ Location-aware  ✅ Rules applied
```

### Sales Workflow (⏳ Needs Work):
```
Sales Order → Invoice → Dispatch → Inventory Update
⏳ Add location  ⏳ Add location  ⏳ Add location & rules  ⏳ Apply rules
```

### Expense Workflow (⏳ To Be Created):
```
Expense → Account → Location Report
✅ New module needed
```

---

## 📋 Detailed Implementation Checklist

### Dispatch Service
- [ ] Add `sourceLocationId` to Dispatch model
- [ ] Add `locationId` to DispatchItem model
- [ ] Update CreateDispatchDto with location fields
- [ ] Update DispatchService to:
  - [ ] Validate location exists and is active
  - [ ] Check stock availability in location
  - [ ] Apply negative stock prevention
  - [ ] Update inventory when status = SHIPPED
  - [ ] Create InventoryTransaction (OUTBOUND)
- [ ] Import LocationConfigurationModule
- [ ] Apply configuration rules
- [ ] Update DispatchModule

### Expense Tracking Module
- [ ] Create Expense model in Prisma schema
- [ ] Create ExpenseCategory enum
- [ ] Create ExpenseStatus enum
- [ ] Create Expense module structure:
  - [ ] ExpenseService
  - [ ] ExpenseController
  - [ ] DTOs (Create, Update, Query, Response)
- [ ] Link to Account model
- [ ] Link to Location model
- [ ] Link to Vendor/Supplier model
- [ ] Link to Bill model (optional)
- [ ] Apply location configuration rules (if applicable)
- [ ] Create ExpenseModule
- [ ] Register in AppModule

### Bill Module
- [ ] Add `locationId` to Bill model (optional)
- [ ] Update CreateBillDto
- [ ] Update BillService to include location
- [ ] Update BillResponseDto to include location
- [ ] Add location filter to BillQueryDto

### Invoice Module
- [ ] Add `locationId` to Invoice model (optional)
- [ ] Update CreateInvoiceDto
- [ ] Update InvoiceService to include location
- [ ] Update InvoiceResponseDto to include location
- [ ] Add location filter to InvoiceQueryDto

### Sales Order Module
- [ ] Add `fulfillmentLocationId` to SalesOrder model
- [ ] Update CreateSalesOrderDto
- [ ] Update SalesOrderService to:
  - [ ] Check stock availability by location
  - [ ] Apply location configuration rules
- [ ] Update SalesOrderResponseDto

---

## 🎯 Recommended Implementation Order

1. **Dispatch Service** (Highest priority - directly updates inventory)
2. **Expense Tracking Module** (High priority - new feature needed)
3. **Bill & Invoice Location Tracking** (Medium priority - reporting)
4. **Sales Order Location Support** (Medium priority - fulfillment)

---

## ✅ Summary

| Module | Location Support | Config Rules | Inventory Update | Priority |
|--------|-----------------|--------------|------------------|----------|
| **Purchase Receive** | ✅ | ✅ | ✅ | ✅ Done |
| **Inventory Adjustment** | ✅ | ✅ | ✅ | ✅ Done |
| **Dispatch** | ❌ | ❌ | ❌ | 🔴 **HIGH** |
| **Expense Tracking** | ❌ | ❌ | N/A | 🔴 **HIGH** |
| **Bill** | ❌ | N/A | N/A | 🟡 Medium |
| **Invoice** | ❌ | N/A | N/A | 🟡 Medium |
| **Sales Order** | ❌ | ❌ | N/A | 🟡 Medium |

---

## 🚀 Next Steps

**Immediate Action**: Enhance Dispatch Service with location support and configuration rules, as it directly updates inventory and is critical for the sales workflow.







