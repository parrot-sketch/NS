# 🏢 Enterprise Location Configuration Architecture

## Overview
This document outlines an enterprise-grade location configuration system that abstracts location management, making it scalable, maintainable, and admin-friendly.

---

## 🎯 Design Principles

1. **Abstraction**: Configuration separated from core location data
2. **Templates**: Pre-configured location types for quick setup
3. **Extensibility**: Custom fields and metadata support
4. **Scalability**: Support for hundreds/thousands of locations
5. **Usability**: Admin-friendly wizards and bulk operations
6. **Validation**: Configurable validation rules
7. **Hierarchy**: Location grouping and relationships

---

## 📐 Architecture Design

### 1. Location Configuration Model

**Purpose**: Abstract location-specific settings and business rules

```prisma
model LocationConfiguration {
  id                String   @id @default(uuid())
  locationId        String   @unique @map("location_id")
  
  // Inventory Settings
  allowNegativeStock Boolean @default(false) @map("allow_negative_stock")
  requireApprovalForAdjustments Boolean @default(false) @map("require_approval_adjustments")
  autoReorderEnabled Boolean @default(false) @map("auto_reorder_enabled")
  reorderThreshold  Decimal? @db.Decimal(10, 2) @map("reorder_threshold")
  
  // Operational Settings
  requiresTemperatureControl Boolean @default(false) @map("requires_temperature_control")
  temperatureRangeMin Decimal? @db.Decimal(5, 2) @map("temperature_range_min")
  temperatureRangeMax Decimal? @db.Decimal(5, 2) @map("temperature_range_max")
  requiresHumidityControl Boolean @default(false) @map("requires_humidity_control")
  humidityRangeMin Decimal? @db.Decimal(5, 2) @map("humidity_range_min")
  humidityRangeMax Decimal? @db.Decimal(5, 2) @map("humidity_range_max")
  
  // Access Control (Future)
  requiresAccessCode Boolean @default(false) @map("requires_access_code")
  accessCode String? @map("access_code")
  
  // Reporting & Analytics
  reportingEnabled Boolean @default(true) @map("reporting_enabled")
  analyticsEnabled Boolean @default(true) @map("analytics_enabled")
  
  // Custom Metadata (JSON for extensibility)
  customFields Json? @map("custom_fields")
  
  createdAt DateTime @default(now()) @map("created_at")
  updatedAt DateTime @updatedAt @map("updated_at")
  
  location Location @relation(fields: [locationId], references: [id], onDelete: Cascade)
  
  @@map("location_configurations")
}
```

---

### 2. Location Template Model

**Purpose**: Pre-configured location types for quick setup

```prisma
model LocationTemplate {
  id            String   @id @default(uuid())
  name          String   // e.g., "Standard Warehouse", "Pharmacy Setup"
  description   String?
  locationType  LocationType @map("location_type")
  
  // Template Defaults
  defaultNamePrefix String? @map("default_name_prefix") // e.g., "Warehouse"
  defaultCodePrefix String? @map("default_code_prefix") // e.g., "WH"
  defaultDescription String? @map("default_description")
  
  // Template Configuration
  configuration Json // Stores LocationConfiguration defaults as JSON
  
  // Template Fields
  includeAddress Boolean @default(true) @map("include_address")
  includeContact Boolean @default(true) @map("include_contact")
  includeTemperatureControl Boolean @default(false) @map("include_temperature_control")
  
  isActive Boolean @default(true) @map("is_active")
  isSystem Boolean @default(false) @map("is_system") // System templates can't be deleted
  
  createdAt DateTime @default(now()) @map("created_at")
  updatedAt DateTime @updatedAt @map("updated_at")
  
  locations Location[]
  
  @@index([locationType])
  @@index([isActive])
  @@map("location_templates")
}
```

---

### 3. Location Group Model

**Purpose**: Organize locations hierarchically (facilities, regions, departments)

```prisma
model LocationGroup {
  id            String   @id @default(uuid())
  name          String
  code          String   @unique
  description   String?
  type          LocationGroupType // FACILITY, REGION, DEPARTMENT, CUSTOM
  parentGroupId String?  @map("parent_group_id") // For hierarchy
  
  // Group Settings
  isActive Boolean @default(true) @map("is_active")
  
  createdAt DateTime @default(now()) @map("created_at")
  updatedAt DateTime @updatedAt @map("updated_at")
  
  // Relations
  parentGroup LocationGroup? @relation("LocationGroupHierarchy", fields: [parentGroupId], references: [id])
  childGroups LocationGroup[] @relation("LocationGroupHierarchy")
  locations Location[]
  
  @@index([code])
  @@index([type])
  @@index([parentGroupId])
  @@map("location_groups")
}

enum LocationGroupType {
  FACILITY      // Hospital, Clinic, etc.
  REGION        // Geographic region
  DEPARTMENT    // Department within facility
  CUSTOM        // Custom grouping
}
```

---

### 4. Enhanced Location Model

**Updates to existing Location model**:

```prisma
model Location {
  // ... existing fields ...
  
  // New fields
  groupId String? @map("group_id") // Optional group assignment
  templateId String? @map("template_id") // Template used to create
  parentLocationId String? @map("parent_location_id") // For sub-locations (e.g., Room within Warehouse)
  
  // Metadata
  metadata Json? // Custom extensible metadata
  
  // Relations
  group LocationGroup? @relation(fields: [groupId], references: [id])
  template LocationTemplate? @relation(fields: [templateId], references: [id])
  parentLocation Location? @relation("LocationHierarchy", fields: [parentLocationId], references: [id])
  childLocations Location[] @relation("LocationHierarchy")
  configuration LocationConfiguration?
  
  // ... existing relations ...
  
  @@index([groupId])
  @@index([templateId])
  @@index([parentLocationId])
}
```

---

## 🚀 Features & Capabilities

### 1. Location Templates

**Use Cases**:
- Quick setup of similar locations
- Standardized configurations
- Bulk location creation

**Features**:
- Pre-defined templates (Warehouse, Pharmacy, Clinic, etc.)
- Custom templates by admin
- Template-based location creation wizard
- Template inheritance and overrides

**Example Templates**:
```typescript
// System Templates
{
  "Standard Warehouse": {
    type: "WAREHOUSE",
    configuration: {
      allowNegativeStock: false,
      autoReorderEnabled: true,
      requiresTemperatureControl: false
    },
    defaultCodePrefix: "WH"
  },
  "Pharmacy": {
    type: "PHARMACY",
    configuration: {
      allowNegativeStock: false,
      requiresApprovalForAdjustments: true,
      requiresTemperatureControl: true,
      temperatureRangeMin: 2,
      temperatureRangeMax: 8
    },
    defaultCodePrefix: "PHARM"
  },
  "Operating Room": {
    type: "OPERATING_ROOM",
    configuration: {
      allowNegativeStock: false,
      requiresApprovalForAdjustments: true,
      requiresAccessCode: true
    },
    defaultCodePrefix: "OR"
  }
}
```

---

### 2. Location Groups

**Use Cases**:
- Organize by facility (Hospital A, Hospital B)
- Organize by region (North, South, East, West)
- Organize by department (Surgery, Emergency, Pharmacy)

**Features**:
- Hierarchical grouping
- Group-based reporting
- Group-based permissions (future)
- Bulk operations on groups

**Example Hierarchy**:
```
Hospital Network
├── Hospital A (Facility)
│   ├── Main Building (Location Group)
│   │   ├── Pharmacy A (Location)
│   │   └── Operating Room 1 (Location)
│   └── Emergency Wing (Location Group)
│       └── Emergency Room (Location)
└── Hospital B (Facility)
    └── ...
```

---

### 3. Location Configuration

**Use Cases**:
- Different business rules per location
- Location-specific operational settings
- Custom validation rules

**Features**:
- Per-location configuration
- Configuration templates
- Configuration inheritance from groups
- Custom fields (JSON) for extensibility

---

### 4. Location Setup Wizard

**Features**:
1. **Template Selection**: Choose from templates or create custom
2. **Basic Information**: Name, code, type, description
3. **Group Assignment**: Assign to location group
4. **Address & Contact**: Fill in location details
5. **Configuration**: Set operational settings
6. **Review & Create**: Preview and confirm

**Bulk Creation**:
- Import from CSV/Excel
- Duplicate existing location
- Create from template with variations

---

### 5. Location Management Features

**Admin Features**:
- **Location Dashboard**: Overview of all locations
- **Location Search & Filter**: By type, group, status
- **Bulk Operations**: Activate/deactivate, assign groups
- **Location Analytics**: Stock levels, transactions per location
- **Location Comparison**: Compare settings across locations
- **Location History**: Audit trail of changes

---

## 📊 Database Schema Summary

### New Models
1. `LocationConfiguration` - Location-specific settings
2. `LocationTemplate` - Pre-configured location types
3. `LocationGroup` - Location organization/hierarchy

### Enhanced Models
1. `Location` - Added groupId, templateId, parentLocationId, metadata

---

## 🔧 Implementation Plan

### Phase 1: Core Configuration (Week 1)
- [ ] Create `LocationConfiguration` model and migration
- [ ] Create `LocationTemplate` model and migration
- [ ] Create `LocationGroup` model and migration
- [ ] Update `Location` model with new fields
- [ ] Create seed data for system templates

### Phase 2: Backend Services (Week 2)
- [ ] `LocationConfigurationService` - CRUD operations
- [ ] `LocationTemplateService` - Template management
- [ ] `LocationGroupService` - Group management
- [ ] Enhanced `LocationService` - Integration with new models
- [ ] Location creation from template
- [ ] Bulk location operations

### Phase 3: API Endpoints (Week 2-3)
- [ ] Configuration endpoints
- [ ] Template endpoints
- [ ] Group endpoints
- [ ] Enhanced location endpoints
- [ ] Bulk operation endpoints

### Phase 4: Frontend UI (Week 3-4)
- [ ] Location setup wizard
- [ ] Template selection UI
- [ ] Group management UI
- [ ] Configuration management UI
- [ ] Location dashboard
- [ ] Bulk import/export

### Phase 5: Integration (Week 4)
- [ ] Integrate configuration into inventory operations
- [ ] Apply configuration rules in services
- [ ] Location-based validation
- [ ] Testing and refinement

---

## 🎨 User Experience Flow

### Creating a Location (Wizard)

1. **Step 1: Choose Template**
   - Select from templates (Warehouse, Pharmacy, etc.)
   - Or "Create Custom"
   - Preview template settings

2. **Step 2: Basic Information**
   - Name (auto-filled from template)
   - Code (auto-generated from template prefix)
   - Type (from template)
   - Description

3. **Step 3: Organization**
   - Assign to Location Group (optional)
   - Set parent location (optional)

4. **Step 4: Details**
   - Address information
   - Contact information

5. **Step 5: Configuration**
   - Review template defaults
   - Override settings as needed
   - Custom fields (if needed)

6. **Step 6: Review & Create**
   - Summary of all settings
   - Create location

### Bulk Location Creation

1. **Option A: Import CSV**
   - Download template
   - Fill in location data
   - Upload and validate
   - Review and import

2. **Option B: Duplicate**
   - Select source location
   - Modify fields
   - Create new location

3. **Option C: Template Batch**
   - Select template
   - Provide list of names/codes
   - Auto-generate locations

---

## 🔐 Configuration Rules Application

### Example: Negative Stock Prevention

```typescript
// In Purchase Receive Service
async create(dto: CreatePurchaseReceiveDto, userId: string) {
  // Get location configuration
  const config = await this.locationConfigService.getByLocationId(dto.locationId);
  
  // Check negative stock rule
  if (!config.allowNegativeStock) {
    // Validate stock won't go negative
    for (const item of dto.items) {
      const currentStock = await this.getStockInLocation(item.productId, dto.locationId);
      if (currentStock < item.quantityReceived) {
        throw new BadRequestException('Cannot receive more than current stock (negative stock not allowed)');
      }
    }
  }
  
  // ... rest of logic
}
```

### Example: Temperature Control

```typescript
// In Product Service
async validateProductForLocation(productId: string, locationId: string) {
  const config = await this.locationConfigService.getByLocationId(locationId);
  const product = await this.getProduct(productId);
  
  if (config.requiresTemperatureControl) {
    if (!product.storageTemperature) {
      throw new BadRequestException('Product must have storage temperature for this location');
    }
    
    if (product.storageTemperature < config.temperatureRangeMin ||
        product.storageTemperature > config.temperatureRangeMax) {
      throw new BadRequestException(`Product temperature ${product.storageTemperature}°C outside location range ${config.temperatureRangeMin}-${config.temperatureRangeMax}°C`);
    }
  }
}
```

---

## 📈 Scalability Considerations

1. **Indexing**: Proper indexes on groupId, templateId, parentLocationId
2. **Caching**: Cache location configurations (Redis)
3. **Pagination**: All list endpoints paginated
4. **Lazy Loading**: Configuration loaded on-demand
5. **Bulk Operations**: Optimized for batch processing

---

## 🧪 Testing Strategy

1. **Unit Tests**: Configuration rules, template creation
2. **Integration Tests**: Location creation from template, group assignment
3. **E2E Tests**: Complete wizard flow, bulk operations
4. **Performance Tests**: Large number of locations

---

## 📝 Migration Strategy

1. Create new tables (LocationConfiguration, LocationTemplate, LocationGroup)
2. Add new fields to Location (nullable initially)
3. Create default system templates
4. Migrate existing locations (assign to default template if needed)
5. Update services to use new models

---

## 🎯 Success Metrics

- **Setup Time**: Reduce location creation time by 70%
- **Consistency**: 100% of locations use templates
- **Scalability**: Support 1000+ locations efficiently
- **User Satisfaction**: Admin-friendly, intuitive interface

---

## 🔮 Future Enhancements

1. **Location Permissions**: Role-based access per location
2. **Location Workflows**: Approval workflows for location changes
3. **Location Analytics**: Advanced reporting per location/group
4. **Location Integration**: External system integration (WMS, etc.)
5. **Location Automation**: Auto-create locations based on rules







