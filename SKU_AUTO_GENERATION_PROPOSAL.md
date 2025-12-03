# 🔢 SKU Auto-Generation Proposal

## What is SKU?

**SKU** = **Stock Keeping Unit**

A SKU is a unique identifier for a product, like a product code or barcode. It's used to:
- Quickly identify products in inventory
- Search and filter products
- Track products across locations
- Generate reports
- Integrate with barcode scanners

**Example SKUs:**
- `ASP-100-001` (Aspirin 100mg)
- `BAND-001` (Bandages)
- `SYR-5ML-001` (5ml Syringes)

---

## Current Implementation

### ❌ **Problem: SKU is Required**
Currently, users **must** manually create a SKU when adding a product:
- Field is required (not optional)
- No auto-generation
- Users have to come up with unique codes themselves
- Can be tedious and error-prone

### Current Code:
```typescript
// backend/src/modules/product/presentation/dtos/product/create-product.dto.ts
@ApiProperty({ description: 'Stock Keeping Unit (unique identifier)', example: 'ASP-100-001' })
@IsString()
sku: string; // ❌ Required, no auto-generation
```

---

## Proposed Solution: Auto-Generate SKU

### ✅ **Make SKU Optional, Auto-Generate if Not Provided**

**Benefits:**
1. **Better UX**: Users don't have to think about SKUs
2. **Consistency**: Auto-generated SKUs follow a pattern
3. **Uniqueness**: System ensures no duplicates
4. **Flexibility**: Users can still provide custom SKUs if they want

### Implementation Strategy

#### **Option 1: Simple Sequential (Recommended)**
Generate SKU based on product name + sequential number:
```
Format: {CATEGORY_PREFIX}-{SEQUENCE}
Examples:
- MED-001 (Medicine category, first product)
- MED-002 (Medicine category, second product)
- SUP-001 (Supply category, first product)
```

#### **Option 2: Name-Based**
Generate SKU from product name:
```
Format: {FIRST_3_LETTERS_OF_NAME}-{SEQUENCE}
Examples:
- ASP-001 (Aspirin)
- BAN-001 (Bandages)
- SYR-001 (Syringes)
```

#### **Option 3: Category + Sequence**
Use category code + sequential number:
```
Format: {CATEGORY_CODE}-{SEQUENCE}
Examples:
- PHARM-001 (Pharmaceuticals)
- MED-001 (Medical Supplies)
- EQUIP-001 (Equipment)
```

#### **Option 4: UUID Short (Simple)**
Use short UUID:
```
Format: {SHORT_UUID}
Examples:
- a3f5b2c1
- d8e9f1a2
```

---

## Recommended Implementation: Option 1 (Category + Sequence)

### Why This Approach?
- ✅ Human-readable
- ✅ Easy to understand
- ✅ Groups products by category
- ✅ Sequential numbers are easy to track
- ✅ Can be customized per category

### Code Changes Needed

#### 1. **Update DTO** - Make SKU Optional
```typescript
// backend/src/modules/product/presentation/dtos/product/create-product.dto.ts
@ApiPropertyOptional({ 
  description: 'Stock Keeping Unit (auto-generated if not provided)', 
  example: 'MED-001' 
})
@IsString()
@IsOptional() // ✅ Make it optional
sku?: string;
```

#### 2. **Update Service** - Auto-Generate Logic
```typescript
// backend/src/modules/product/application/services/product.service.ts

async create(dto: CreateProductDto, userId: string): Promise<ProductResponseDto> {
  // Auto-generate SKU if not provided
  let sku = dto.sku;
  if (!sku) {
    sku = await this.generateSku(dto.category);
  }

  // Check if SKU already exists
  const existingSku = await this.prisma.product.findUnique({
    where: { sku },
  });
  if (existingSku) {
    // If auto-generated SKU exists, try again with next number
    if (!dto.sku) {
      sku = await this.generateSku(dto.category, true);
    } else {
      throw new BadRequestException(`Product with SKU "${dto.sku}" already exists`);
    }
  }

  // ... rest of create logic
}

/**
 * Generate a unique SKU based on category
 */
private async generateSku(category: ProductCategory, retry: boolean = false): Promise<string> {
  // Get category prefix (first 3-5 letters, uppercase)
  const categoryPrefix = this.getCategoryPrefix(category);
  
  // Find the highest sequence number for this category
  const lastProduct = await this.prisma.product.findFirst({
    where: {
      sku: {
        startsWith: `${categoryPrefix}-`,
      },
    },
    orderBy: {
      sku: 'desc',
    },
  });

  let sequence = 1;
  if (lastProduct && lastProduct.sku) {
    // Extract sequence number from last SKU
    const match = lastProduct.sku.match(/-(\d+)$/);
    if (match) {
      sequence = parseInt(match[1], 10) + 1;
    }
  }

  // If retry, increment sequence
  if (retry) {
    sequence += 1;
  }

  // Format: CATEGORY-001, CATEGORY-002, etc.
  return `${categoryPrefix}-${String(sequence).padStart(3, '0')}`;
}

/**
 * Get category prefix for SKU generation
 */
private getCategoryPrefix(category: ProductCategory): string {
  const prefixMap: Record<ProductCategory, string> = {
    PHARMACEUTICAL: 'PHARM',
    MEDICAL_SUPPLY: 'MED',
    EQUIPMENT: 'EQUIP',
    CONSUMABLE: 'CONS',
    INSTRUMENT: 'INST',
    DISPOSABLE: 'DISP',
    // Add more as needed
  };
  
  return prefixMap[category] || 'PROD';
}
```

#### 3. **Update Schema** - Make SKU Optional in Database (if needed)
```prisma
// Currently SKU is required in schema, but we can keep it required
// and just auto-generate it in the service layer
sku String @unique // Keep required, but auto-generate if not provided
```

---

## Alternative: Even Simpler Approach

If you want the **simplest possible** implementation:

### Just Use UUID Short
```typescript
private async generateSku(): Promise<string> {
  // Generate short UUID (8 characters)
  return uuidv4().substring(0, 8).toUpperCase();
}
```

**Pros:**
- ✅ Very simple
- ✅ Guaranteed unique
- ✅ No category logic needed

**Cons:**
- ❌ Not human-readable
- ❌ Hard to remember
- ❌ No category grouping

---

## Recommendation

**Use Option 1 (Category + Sequence)** because:
1. **User-friendly**: Easy to read and understand
2. **Organized**: Groups products by category
3. **Scalable**: Works for any number of products
4. **Flexible**: Users can still provide custom SKUs

### Example Output:
```
Category: PHARMACEUTICAL
- PHARM-001 (Aspirin)
- PHARM-002 (Ibuprofen)
- PHARM-003 (Paracetamol)

Category: MEDICAL_SUPPLY
- MED-001 (Bandages)
- MED-002 (Gauze)
- MED-003 (Tape)
```

---

## Migration Strategy

1. **Make SKU optional in DTO** ✅
2. **Add auto-generation logic** ✅
3. **Update existing products** (optional):
   - For products without SKU, generate one
   - Or leave as-is if they already have SKUs

---

## User Experience

### Before (Current):
```
Create Product Form:
- Name: [Aspirin 100mg]
- SKU: [???] ← User has to think of something unique
- Category: [Pharmaceutical]
```

### After (Proposed):
```
Create Product Form:
- Name: [Aspirin 100mg]
- SKU: [PHARM-001] ← Auto-generated, user can override if needed
- Category: [Pharmaceutical]
```

**Or even better:**
```
Create Product Form:
- Name: [Aspirin 100mg]
- SKU: [Auto-generate] ← Checkbox or hidden field
- Category: [Pharmaceutical]
```

---

## Summary

**SKU is important** for inventory management, but **users shouldn't have to create it manually**.

**Solution**: Auto-generate SKU based on category + sequence number, but allow users to override if they want a custom SKU.

**Benefits**:
- ✅ Better UX
- ✅ Consistent format
- ✅ Guaranteed uniqueness
- ✅ Still flexible for custom SKUs







