# Location Transfer System - Modular Architecture

## 📁 Module Structure

The location transfer module follows a **modular, maintainable design** with clear separation of concerns:

```
location-transfer/
├── application/
│   ├── services/                    # Focused service classes
│   │   ├── location-transfer.service.ts      # Main orchestrator
│   │   ├── transfer-request.service.ts       # Request creation & validation
│   │   ├── transfer-approval.service.ts      # Approval/rejection workflow
│   │   ├── transfer-execution.service.ts      # Shipping & receiving
│   │   ├── transfer-query.service.ts          # Queries & listing
│   │   └── transfer-validation.service.ts    # Stock & location validation
│   └── utils/                       # Shared utilities
│       ├── transfer-number-generator.ts      # Unique number generation
│       └── transfer-mapper.util.ts            # DTO mapping (DRY)
├── presentation/
│   ├── controllers/
│   │   └── location-transfer.controller.ts   # REST API endpoints
│   └── dtos/
│       └── location-transfer/
│           ├── create-location-transfer.dto.ts
│           ├── approve-transfer.dto.ts
│           ├── ship-transfer.dto.ts
│           ├── receive-transfer.dto.ts
│           ├── location-transfer-query.dto.ts
│           └── location-transfer-response.dto.ts
└── location-transfer.module.ts      # NestJS module configuration
```

---

## 🎯 Service Responsibilities

### 1. **LocationTransferService** (Orchestrator)
**Purpose:** Main public API - delegates to specialized services

**Responsibilities:**
- Route requests to appropriate specialized services
- Provide unified interface for controller
- Handle cancellation logic (simple enough to stay here)

**Methods:**
- `create()` → delegates to `TransferRequestService`
- `getById()` → delegates to `TransferQueryService`
- `list()` → delegates to `TransferQueryService`
- `approve()` → delegates to `TransferApprovalService`
- `reject()` → delegates to `TransferApprovalService`
- `ship()` → delegates to `TransferExecutionService`
- `receive()` → delegates to `TransferExecutionService`
- `cancel()` → handles cancellation
- `getInTransitInventory()` → delegates to `TransferQueryService`

---

### 2. **TransferRequestService**
**Purpose:** Handle transfer request creation

**Responsibilities:**
- Validate locations (active, not same)
- Validate stock availability
- Generate transfer number
- Determine if approval is required
- Create transfer with items and lots
- Handle transaction management

**Dependencies:**
- `TransferValidationService` - for validation
- `TransferNumberGenerator` - for number generation
- `PrismaService` - for database operations

---

### 3. **TransferApprovalService**
**Purpose:** Handle approval/rejection workflow

**Responsibilities:**
- Approve pending transfers
- Reject pending transfers
- Validate transfer status before approval/rejection
- Update approval metadata

**Dependencies:**
- `PrismaService` - for database operations

---

### 4. **TransferExecutionService**
**Purpose:** Handle shipping and receiving operations

**Responsibilities:**
- Ship transfers (decrease source stock, create transactions)
- Receive transfers (increase destination stock, create transactions)
- Handle partial receipts
- Update lot quantities
- Calculate costs using costing service
- Create inventory transactions
- Determine final status (RECEIVED, PARTIAL, IN_TRANSIT)

**Dependencies:**
- `InventoryCostingService` - for cost calculations
- `PrismaService` - for database operations

---

### 5. **TransferQueryService**
**Purpose:** Handle queries and data retrieval

**Responsibilities:**
- Get transfer by ID
- List transfers with filters and pagination
- Get in-transit inventory
- Build complex queries
- Map results to DTOs

**Dependencies:**
- `PrismaService` - for database operations
- `TransferMapper` - for DTO mapping

---

### 6. **TransferValidationService**
**Purpose:** Centralized validation logic

**Responsibilities:**
- Validate locations exist and are active
- Validate source ≠ destination
- Validate stock availability
- Validate lot quantities
- Apply location configuration rules
- Validate stock operations

**Dependencies:**
- `LocationConfigurationRulesService` - for location rules
- `PrismaService` - for database operations

---

### 7. **TransferNumberGenerator** (Utility)
**Purpose:** Generate unique transfer numbers

**Format:** `TRANS-YYYYMM-####`

**Dependencies:**
- `PrismaService` - to count existing transfers

---

### 8. **TransferMapper** (Utility)
**Purpose:** Centralized DTO mapping

**Benefits:**
- DRY (Don't Repeat Yourself)
- Single source of truth for mapping logic
- Easy to maintain and update

---

## 🔄 Data Flow

### Create Transfer Request
```
Controller → LocationTransferService → TransferRequestService
                                          ├→ TransferValidationService
                                          └→ TransferNumberGenerator
```

### Approve Transfer
```
Controller → LocationTransferService → TransferApprovalService
```

### Ship Transfer
```
Controller → LocationTransferService → TransferExecutionService
                                          └→ InventoryCostingService
```

### Receive Transfer
```
Controller → LocationTransferService → TransferExecutionService
                                          └→ InventoryCostingService
```

### Query Transfers
```
Controller → LocationTransferService → TransferQueryService
                                          └→ TransferMapper
```

---

## ✅ Benefits of This Structure

### 1. **Single Responsibility Principle**
Each service has one clear purpose:
- Request service = creation
- Approval service = approval workflow
- Execution service = shipping/receiving
- Query service = data retrieval
- Validation service = validation logic

### 2. **Maintainability**
- Small, focused files (200-400 lines each)
- Easy to locate specific functionality
- Changes are isolated to relevant services

### 3. **Testability**
- Each service can be tested independently
- Easy to mock dependencies
- Clear test boundaries

### 4. **Scalability**
- Easy to add new features without touching existing code
- Can extract services further if they grow
- Clear extension points

### 5. **Code Reusability**
- Validation logic reused across services
- Mapper utility prevents duplication
- Number generator is reusable

### 6. **Team Collaboration**
- Multiple developers can work on different services
- Clear ownership boundaries
- Reduced merge conflicts

---

## 📊 File Size Comparison

| Service | Lines of Code | Responsibility |
|---------|--------------|----------------|
| LocationTransferService | ~150 | Orchestration |
| TransferRequestService | ~200 | Request creation |
| TransferApprovalService | ~150 | Approval workflow |
| TransferExecutionService | ~400 | Shipping/receiving |
| TransferQueryService | ~200 | Queries |
| TransferValidationService | ~200 | Validation |
| TransferNumberGenerator | ~30 | Number generation |
| TransferMapper | ~80 | DTO mapping |

**Total:** ~1,410 lines across 8 focused files  
**vs.** Single service: Would be ~1,500+ lines in one file

---

## 🎨 Design Patterns Used

1. **Service Layer Pattern** - Business logic separated from controllers
2. **Facade Pattern** - LocationTransferService as facade to specialized services
3. **Strategy Pattern** - Different execution strategies (ship vs receive)
4. **Repository Pattern** - Prisma as data access layer
5. **DTO Pattern** - Data transfer objects for API contracts
6. **Utility Pattern** - Shared utilities (mapper, generator)

---

## 🔌 Module Dependencies

```
LocationTransferModule
├── LocationConfigurationModule (for validation rules)
├── InventoryCostingModule (for cost calculations)
├── PrismaService (database)
└── JwtAuthGuard (authentication)
```

---

## 📝 Next Steps

1. ✅ Backend services complete
2. ⏳ Create database migration
3. ⏳ Build frontend service
4. ⏳ Create frontend components
5. ⏳ Add notifications
6. ⏳ Integration testing

---

**Last Updated:** Phase 1 - Backend Complete  
**Status:** ✅ Modular architecture implemented, ready for frontend









