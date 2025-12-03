# 🏗️ Foundational Implementation Plan - Medical Inventory Management System

## Executive Summary

This document outlines a foundational implementation plan to scale the medical inventory management system to enterprise-grade standards. The plan prioritizes **infrastructure and foundational enhancements** that must be in place before building higher-level features.

**System Scope:** Inventory Management, Purchases, Sales, Accounts, Reporting  
**Excluded:** Patient Management (handled by separate EHR/EMR systems)

**Document Version:** 1.0  
**Date:** 2024

---

## Table of Contents

1. [Foundation Principles](#foundation-principles)
2. [Phase 0: Critical Infrastructure Foundation](#phase-0-critical-infrastructure-foundation)
3. [Phase 1: Data Model & Database Foundation](#phase-1-data-model--database-foundation)
4. [Phase 2: Core Inventory Infrastructure](#phase-2-core-inventory-infrastructure)
5. [Phase 3: Financial & Reporting Infrastructure](#phase-3-financial--reporting-infrastructure)
6. [Phase 4: Medical Compliance Infrastructure](#phase-4-medical-compliance-infrastructure)
7. [Implementation Timeline](#implementation-timeline)
8. [Success Criteria](#success-criteria)

---

## Foundation Principles

### Core Focus Areas
1. **Inventory Management** - Stock tracking, multi-location, adjustments
2. **Purchases** - Vendors, purchase orders, receiving, bills, payments
3. **Sales** - Customers, sales orders, invoices, payments
4. **Accounts** - Chart of accounts, financial tracking
5. **Reporting** - Inventory reports, financial reports, compliance reports

### Excluded from Scope
- ❌ Patient management
- ❌ Patient case tracking
- ❌ Patient assignment workflows
- ❌ EHR/EMR integration (future consideration only)

### Foundation-First Approach
**Rule:** Build infrastructure before features. Each phase must be completed before moving to the next.

---

## Phase 0: Critical Infrastructure Foundation

**Duration:** Weeks 1-4  
**Goal:** Establish the foundational infrastructure that all other features depend on.

### 0.1 Multi-Location Infrastructure (Weeks 1-2)

**Why First:** Everything else depends on multi-location support. Without this, the system cannot scale to enterprise level.

#### Database Schema
- [ ] Create `Location` model migration
  - Location types: WAREHOUSE, PHARMACY, CLINIC, STORAGE_ROOM, LABORATORY, OPERATING_ROOM, EMERGENCY_ROOM
  - Location hierarchy support (parent-child relationships)
  - Default location configuration
- [ ] Create `InventoryLocation` model migration
  - Product-location stock tracking
  - Location-specific pricing
  - Location-specific min/max stock levels
  - Reserved quantity tracking
- [ ] Update `InventoryTransaction` to include `locationId`
- [ ] Create default location for existing data migration

#### Backend Infrastructure
- [ ] Location service (CRUD operations)
- [ ] Location repository
- [ ] Inventory location service
- [ ] Stock aggregation service (sum across locations)
- [ ] Location-aware transaction service
- [ ] API endpoints:
  - `GET /locations` - List all locations
  - `POST /locations` - Create location
  - `GET /locations/:id` - Get location details
  - `PATCH /locations/:id` - Update location
  - `DELETE /locations/:id` - Delete location
  - `GET /inventory/locations` - Get inventory by location
  - `GET /inventory/locations/:locationId` - Get inventory for specific location

#### Frontend Infrastructure
- [ ] Location management UI
  - Location list page
  - Location form (create/edit)
  - Location details page
- [ ] Location selector component (reusable)
- [ ] Location context/provider
- [ ] Update inventory views to show location
- [ ] Location filter in inventory lists

#### Data Migration
- [ ] Create default "Main Warehouse" location
- [ ] Migrate existing `Product.stockQuantity` to `InventoryLocation`
- [ ] Create inventory location records for all existing products
- [ ] Verify data integrity after migration

**Success Criteria:**
- ✅ All existing stock data migrated to location-based model
- ✅ Can create and manage multiple locations
- ✅ Stock tracked per location
- ✅ No data loss during migration

---

### 0.2 Enhanced Audit Logging Infrastructure (Week 3)

**Why:** Compliance and traceability require comprehensive audit trails. This must be in place before building compliance features.

#### Database Schema
- [ ] Enhance `AuditLog` model:
  - Add `locationId` field (for location-specific actions)
  - Add `metadata` JSON field (flexible data storage)
  - Add `resourceType` enum (PRODUCT, ORDER, INVENTORY, LOCATION, etc.)
  - Add `severity` field (INFO, WARNING, ERROR, CRITICAL)
  - Add indexes for common queries
- [ ] Create `AuditLogQuery` model (for complex audit queries)
- [ ] Create audit log retention policy

#### Backend Infrastructure
- [ ] Audit service with standardized logging
- [ ] Audit decorator/interceptor (auto-log API calls)
- [ ] Audit middleware (capture request context)
- [ ] Audit query service (complex queries)
- [ ] Audit export service (compliance reports)
- [ ] API endpoints:
  - `GET /audit-logs` - Query audit logs (with filters)
  - `GET /audit-logs/:id` - Get specific audit log
  - `GET /audit-logs/export` - Export audit logs

#### Frontend Infrastructure
- [ ] Audit log viewer component
- [ ] Audit log filters (date, user, resource, action)
- [ ] Audit log export functionality
- [ ] Audit trail display in detail pages

**Success Criteria:**
- ✅ All critical actions logged automatically
- ✅ Can query audit logs by multiple criteria
- ✅ Audit logs exportable for compliance
- ✅ Performance impact minimal (< 50ms overhead)

---

### 0.3 Data Validation & Integrity Layer (Week 4)

**Why:** Data quality is critical. Validation must be centralized and consistent.

#### Backend Infrastructure
- [ ] Validation service layer
  - Product validation (SKU uniqueness, required fields)
  - Inventory validation (stock levels, location existence)
  - Order validation (quantities, pricing)
  - Medical identifier validation (GTIN, NDC, UDI formats)
- [ ] Business rule engine
  - Stock level rules
  - Pricing rules
  - Medical compliance rules
- [ ] Data integrity checks
  - Stock reconciliation checks
  - Transaction balance checks
  - Reference integrity checks
- [ ] Validation decorators/guards

#### Frontend Infrastructure
- [ ] Form validation utilities
- [ ] Real-time validation feedback
- [ ] Validation error display components
- [ ] Medical identifier format validators

**Success Criteria:**
- ✅ All data validated before persistence
- ✅ Consistent validation rules across frontend/backend
- ✅ Clear validation error messages
- ✅ Medical identifiers validated for format

---

## Phase 1: Data Model & Database Foundation

**Duration:** Weeks 5-8  
**Goal:** Complete the database schema to support all enterprise features.

### 1.1 Enhanced Product Schema (Week 5)

#### Database Schema
- [ ] Add medical-specific fields to `Product`:
  - `isControlledSubstance` (boolean)
  - `requiresRefrigeration` (boolean)
  - `sterilizationRequired` (boolean)
  - `temperatureRangeMin` (decimal)
  - `temperatureRangeMax` (decimal)
  - `lastSterilizationDate` (datetime)
  - `sterilizationExpiryDate` (datetime)
  - `sterilizationMethod` (string)
  - `recallStatus` (enum: NONE, ACTIVE, RESOLVED)
  - `recallReason` (text)
  - `recallDate` (datetime)
  - `deaNumber` (string, for controlled substances)
  - `fdaApprovalNumber` (string)
  - `manufacturerLotNumber` (string)
- [ ] Create indexes on medical fields
- [ ] Add constraints (e.g., temperature range validation)

#### Backend Infrastructure
- [ ] Product service enhancements
- [ ] Medical product validation
- [ ] Medical identifier parsing/validation

#### Frontend Infrastructure
- [ ] Medical fields in product form
- [ ] Medical field validation
- [ ] Medical compliance indicators

**Success Criteria:**
- ✅ All medical fields in database
- ✅ Medical data validated
- ✅ Forms support medical fields

---

### 1.2 Stock Valuation Foundation (Week 6)

**Why:** Financial reporting requires proper cost accounting.

#### Database Schema
- [ ] Create `StockValuation` model:
  - Product ID
  - Location ID
  - Valuation method (FIFO, LIFO, AVERAGE)
  - Cost basis per lot/batch
  - Quantity per lot/batch
  - Total value
- [ ] Create `CostBasis` model (track cost per lot/batch)
- [ ] Update `InventoryTransaction` to track cost basis

#### Backend Infrastructure
- [ ] Valuation service (FIFO, LIFO, Average Cost)
- [ ] Cost basis tracking service
- [ ] Valuation calculation service
- [ ] API endpoints for valuation reports

#### Frontend Infrastructure
- [ ] Valuation method selector
- [ ] Cost basis display
- [ ] Valuation reports

**Success Criteria:**
- ✅ Can track cost basis per lot/batch
- ✅ Can calculate inventory value using different methods
- ✅ Valuation reports accurate

---

### 1.3 Enhanced Transaction Model (Week 7)

#### Database Schema
- [ ] Enhance `InventoryTransaction`:
  - Add `fromLocationId` and `toLocationId` (for transfers)
  - Add `costBasis` (for valuation)
  - Add `batchNumber` (link to specific batch)
  - Add `expiryDate` (for batch tracking)
  - Add `referenceType` (ORDER, ADJUSTMENT, TRANSFER, etc.)
- [ ] Create `BatchTracking` model:
  - Product ID
  - Batch/Lot number
  - Location ID
  - Quantity
  - Expiry date
  - Cost basis
- [ ] Create indexes for batch queries

#### Backend Infrastructure
- [ ] Batch tracking service
- [ ] FIFO/LIFO batch selection service
- [ ] Batch expiry tracking service
- [ ] Transaction service enhancements

#### Frontend Infrastructure
- [ ] Batch tracking display
- [ ] Batch selection in transactions
- [ ] Batch expiry alerts

**Success Criteria:**
- ✅ Can track inventory by batch/lot
- ✅ FIFO/LIFO batch selection works
- ✅ Batch expiry tracked and alerted

---

### 1.4 Reporting Data Foundation (Week 8)

#### Database Schema
- [ ] Create materialized views for common reports:
  - `inventory_summary_view`
  - `sales_summary_view`
  - `purchase_summary_view`
  - `financial_summary_view`
- [ ] Create report cache tables
- [ ] Create indexes for report queries

#### Backend Infrastructure
- [ ] Report data service
- [ ] Report aggregation service
- [ ] Report caching service
- [ ] Report export service (PDF, Excel, CSV)

#### Frontend Infrastructure
- [ ] Report list page
- [ ] Report viewer component
- [ ] Report export functionality

**Success Criteria:**
- ✅ Report queries optimized
- ✅ Reports can be exported
- ✅ Report data cached for performance

---

## Phase 2: Core Inventory Infrastructure

**Duration:** Weeks 9-12  
**Goal:** Build robust inventory management infrastructure.

### 2.1 Stock Transfer Infrastructure (Week 9)

#### Backend Infrastructure
- [ ] Stock transfer service
- [ ] Transfer validation (sufficient stock, location exists)
- [ ] Transfer transaction creation
- [ ] Transfer approval workflow (if needed)
- [ ] API endpoints:
  - `POST /inventory/transfers` - Create transfer
  - `GET /inventory/transfers` - List transfers
  - `GET /inventory/transfers/:id` - Get transfer details
  - `PATCH /inventory/transfers/:id` - Update transfer status

#### Frontend Infrastructure
- [ ] Stock transfer form
- [ ] Transfer list page
- [ ] Transfer details page
- [ ] Transfer status tracking

**Success Criteria:**
- ✅ Can transfer stock between locations
- ✅ Transfers create proper transactions
- ✅ Stock balances update correctly

---

### 2.2 Stock Reservation Infrastructure (Week 10)

#### Database Schema
- [ ] Create `StockReservation` model:
  - Product ID
  - Location ID
  - Quantity reserved
  - Reserved for (order ID, etc.)
  - Expiry date
  - Status (ACTIVE, FULFILLED, CANCELLED)

#### Backend Infrastructure
- [ ] Reservation service
- [ ] Reservation validation
- [ ] Auto-release expired reservations
- [ ] API endpoints for reservations

#### Frontend Infrastructure
- [ ] Reservation display
- [ ] Reservation management

**Success Criteria:**
- ✅ Can reserve stock for orders
- ✅ Reserved stock excluded from available quantity
- ✅ Reservations auto-release when expired

---

### 2.3 Cycle Counting Infrastructure (Week 11)

#### Database Schema
- [ ] Create `CycleCount` model:
  - Location ID
  - Product ID
  - Counted quantity
  - System quantity
  - Variance
  - Counted by user
  - Count date
  - Status (PENDING, APPROVED, REJECTED)

#### Backend Infrastructure
- [ ] Cycle count service
- [ ] Variance calculation
- [ ] Count approval workflow
- [ ] Auto-adjustment on approval
- [ ] API endpoints

#### Frontend Infrastructure
- [ ] Cycle count form
- [ ] Cycle count list
- [ ] Variance display
- [ ] Approval workflow UI

**Success Criteria:**
- ✅ Can perform cycle counts
- ✅ Variances calculated correctly
- ✅ Adjustments created on approval

---

### 2.4 Physical Inventory Audit Infrastructure (Week 12)

#### Database Schema
- [ ] Create `PhysicalAudit` model:
  - Audit number
  - Location ID
  - Audit date
  - Status (PLANNED, IN_PROGRESS, COMPLETED)
  - Items counted
  - Variances found
  - Approved by

#### Backend Infrastructure
- [ ] Audit service
- [ ] Audit planning
- [ ] Audit execution
- [ ] Variance reconciliation
- [ ] API endpoints

#### Frontend Infrastructure
- [ ] Audit planning UI
- [ ] Audit execution UI
- [ ] Audit reports

**Success Criteria:**
- ✅ Can plan and execute physical audits
- ✅ Audit results tracked
- ✅ Variances reconciled

---

## Phase 3: Financial & Reporting Infrastructure

**Duration:** Weeks 13-16  
**Goal:** Build comprehensive financial and reporting infrastructure.

### 3.1 Enhanced Chart of Accounts (Week 13)

#### Database Schema
- [ ] Enhance `Account` model:
  - Add account hierarchy depth
  - Add account numbering system
  - Add account categories
  - Add account tags
- [ ] Create account templates for medical facilities

#### Backend Infrastructure
- [ ] Account hierarchy service
- [ ] Account validation
- [ ] Account setup wizard
- [ ] API endpoints

#### Frontend Infrastructure
- [ ] Account tree view
- [ ] Account form enhancements
- [ ] Account setup wizard

**Success Criteria:**
- ✅ Account hierarchy works correctly
- ✅ Account numbering system enforced
- ✅ Medical facility account templates available

---

### 3.2 Financial Reporting Infrastructure (Week 14)

#### Backend Infrastructure
- [ ] Financial report service
- [ ] Report templates:
  - Inventory valuation report
  - Cost of goods sold (COGS)
  - Profit margin analysis
  - Accounts receivable aging
  - Accounts payable aging
- [ ] Report calculation engine
- [ ] Report export service

#### Frontend Infrastructure
- [ ] Financial reports page
- [ ] Report viewer
- [ ] Report export

**Success Criteria:**
- ✅ Financial reports accurate
- ✅ Reports exportable
- ✅ Report performance acceptable

---

### 3.3 Inventory Reporting Infrastructure (Week 15)

#### Backend Infrastructure
- [ ] Inventory report service
- [ ] Report types:
  - Stock levels by location
  - Stock movement report
  - Expiry report
  - Low stock report
  - Stock aging report
  - ABC analysis
  - Inventory turnover
- [ ] Report filters and parameters
- [ ] Report scheduling service

#### Frontend Infrastructure
- [ ] Inventory reports page
- [ ] Report filters UI
- [ ] Scheduled reports management

**Success Criteria:**
- ✅ All inventory reports available
- ✅ Reports can be scheduled
- ✅ Report filters work correctly

---

### 3.4 Compliance Reporting Infrastructure (Week 16)

#### Backend Infrastructure
- [ ] Compliance report service
- [ ] Report types:
  - Audit trail report
  - User activity report
  - Regulatory compliance report
  - DEA controlled substance report (if applicable)
  - FDA documentation report
- [ ] Report export for compliance

#### Frontend Infrastructure
- [ ] Compliance reports page
- [ ] Compliance report viewer
- [ ] Compliance report export

**Success Criteria:**
- ✅ Compliance reports available
- ✅ Reports meet regulatory requirements
- ✅ Reports exportable for audits

---

## Phase 4: Medical Compliance Infrastructure

**Duration:** Weeks 17-20  
**Goal:** Build medical-specific compliance infrastructure.

### 4.1 Sterilization Tracking Infrastructure (Week 17)

#### Database Schema
- [ ] Create `SterilizationRecord` model:
  - Product ID
  - Location ID
  - Sterilization date
  - Sterilization method
  - Sterilization expiry date
  - Sterilized by user
  - Sterilization cycle number
  - Status (VALID, EXPIRED)

#### Backend Infrastructure
- [ ] Sterilization service
- [ ] Sterilization expiry tracking
- [ ] Sterilization alerts
- [ ] API endpoints

#### Frontend Infrastructure
- [ ] Sterilization tracking UI
- [ ] Sterilization schedule
- [ ] Sterilization alerts

**Success Criteria:**
- ✅ Sterilization tracked per item
- ✅ Expiry alerts work
- ✅ Sterilization history available

---

### 4.2 Temperature Monitoring Infrastructure (Week 18)

#### Database Schema
- [ ] Create `TemperatureReading` model:
  - Product ID
  - Location ID
  - Temperature value
  - Reading date/time
  - Sensor ID (if applicable)
  - Status (NORMAL, WARNING, CRITICAL)

#### Backend Infrastructure
- [ ] Temperature monitoring service
- [ ] Temperature alert service
- [ ] Temperature history service
- [ ] API endpoints

#### Frontend Infrastructure
- [ ] Temperature monitoring dashboard
- [ ] Temperature alerts
- [ ] Temperature history charts

**Success Criteria:**
- ✅ Temperature readings tracked
- ✅ Alerts trigger on deviations
- ✅ Temperature history available

---

### 4.3 Controlled Substance Tracking Infrastructure (Week 19)

#### Backend Infrastructure
- [ ] Controlled substance service
- [ ] DEA number validation
- [ ] Controlled substance access controls
- [ ] Controlled substance reporting
- [ ] API endpoints

#### Frontend Infrastructure
- [ ] Controlled substance indicators
- [ ] Controlled substance reports
- [ ] Access control UI

**Success Criteria:**
- ✅ Controlled substances identified
- ✅ Access controls enforced
- ✅ DEA reporting available

---

### 4.4 Recall Management Infrastructure (Week 20)

#### Database Schema
- [ ] Create `Recall` model:
  - Recall number
  - Product ID (or batch)
  - Recall status
  - Recall reason
  - Recall date
  - Affected locations
  - Resolution date

#### Backend Infrastructure
- [ ] Recall service
- [ ] Recall notification service
- [ ] Recall tracking service
- [ ] API endpoints

#### Frontend Infrastructure
- [ ] Recall management UI
- [ ] Recall notifications
- [ ] Recall reports

**Success Criteria:**
- ✅ Recalls can be created and tracked
- ✅ Notifications sent for recalls
- ✅ Recall reports available

---

## Implementation Timeline

### Summary Timeline

| Phase | Duration | Weeks | Focus |
|-------|----------|-------|-------|
| **Phase 0** | 4 weeks | 1-4 | Critical Infrastructure |
| **Phase 1** | 4 weeks | 5-8 | Data Model Foundation |
| **Phase 2** | 4 weeks | 9-12 | Core Inventory Infrastructure |
| **Phase 3** | 4 weeks | 13-16 | Financial & Reporting |
| **Phase 4** | 4 weeks | 17-20 | Medical Compliance |
| **Total** | **20 weeks** | **1-20** | **Foundation Complete** |

### Critical Path

**Must Complete in Order:**
1. Phase 0.1 (Multi-Location) - **BLOCKS EVERYTHING**
2. Phase 0.2 (Audit Logging) - Required for compliance
3. Phase 0.3 (Validation) - Required for data quality
4. Phase 1 (Data Model) - Required for all features
5. Phase 2 (Inventory) - Core functionality
6. Phase 3 (Financial) - Business requirements
7. Phase 4 (Medical) - Compliance requirements

---

## Success Criteria

### Phase 0 Success Criteria
- ✅ Multi-location inventory fully functional
- ✅ All existing data migrated successfully
- ✅ Audit logging comprehensive and performant
- ✅ Data validation consistent and reliable

### Phase 1 Success Criteria
- ✅ All medical fields in database
- ✅ Stock valuation methods working
- ✅ Batch tracking functional
- ✅ Reporting data foundation ready

### Phase 2 Success Criteria
- ✅ Stock transfers working
- ✅ Reservations functional
- ✅ Cycle counting operational
- ✅ Physical audits supported

### Phase 3 Success Criteria
- ✅ Financial reports accurate
- ✅ Inventory reports comprehensive
- ✅ Compliance reports available
- ✅ Reports performant and exportable

### Phase 4 Success Criteria
- ✅ Sterilization tracking operational
- ✅ Temperature monitoring functional
- ✅ Controlled substances tracked
- ✅ Recall management working

### Overall Success Criteria
- ✅ System scales to enterprise level
- ✅ All foundational infrastructure in place
- ✅ Ready for advanced features (automation, integrations)
- ✅ Compliance requirements met
- ✅ Performance acceptable (< 2s page loads, < 500ms API calls)

---

## Next Steps After Foundation

Once the foundation is complete, the system will be ready for:

1. **Automation Features**
   - Automated reordering
   - Demand forecasting
   - Automated alerts

2. **Integration Features**
   - Barcode scanner integration
   - API for external systems
   - Webhook support

3. **Advanced Features**
   - AI/ML demand forecasting
   - Advanced analytics
   - Workflow automation

---

## Resources Required

### Team Structure
- **2-3 Backend Developers** - Database, APIs, services
- **2 Frontend Developers** - UI, components, forms
- **1 DevOps Engineer** - Infrastructure, deployment
- **1 QA Engineer** - Testing, validation

### Technology Stack
- **Database:** PostgreSQL (already in place)
- **Backend:** NestJS (already in place)
- **Frontend:** Next.js (already in place)
- **Caching:** Redis (already in place)

### External Dependencies
- None required for foundation phases
- Future: Barcode scanner libraries, temperature sensor APIs

---

**Document Version:** 1.0  
**Last Updated:** 2024  
**Next Review:** After Phase 0 completion







