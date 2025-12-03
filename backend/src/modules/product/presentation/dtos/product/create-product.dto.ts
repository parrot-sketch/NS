import {
  IsString,
  IsOptional,
  IsNumber,
  IsEnum,
  IsInt,
  Min,
  Max,
  IsDateString,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ProductCategory, ProductStatus, CostingMethod } from '@prisma/client';

export class CreateProductDto {
  @ApiPropertyOptional({
    description: 'Stock Keeping Unit (auto-generated if not provided)',
    example: 'MED-001',
  })
  @IsString()
  @IsOptional()
  sku?: string;

  @ApiProperty({ description: 'Product name', example: 'Aspirin 100mg Tablets' })
  @IsString()
  name: string;

  @ApiPropertyOptional({ description: 'Product description' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ description: 'Product category', enum: ProductCategory })
  @IsEnum(ProductCategory)
  category: ProductCategory;

  @ApiProperty({ description: 'Unit of measure', example: 'unit' })
  @IsString()
  unit: string;

  @ApiProperty({ description: 'Unit price', example: 9.99 })
  @IsNumber()
  unitPrice: number;

  @ApiPropertyOptional({
    description: 'Current stock quantity (DEPRECATED: Use InventoryLocation instead). If provided, will create InventoryLocation record.',
    default: 0,
  })
  @IsInt()
  @Min(0)
  @IsOptional()
  stockQuantity?: number;

  @ApiPropertyOptional({
    description: 'Location ID for initial stock. If not provided and stockQuantity > 0, will use default location.',
  })
  @IsString()
  @IsOptional()
  locationId?: string;

  @ApiPropertyOptional({
    description:
      'Whether this product requires inventory tracking (true for physical items, false for services)',
    default: true,
  })
  @IsOptional()
  trackInventory?: boolean;

  @ApiPropertyOptional({ description: 'Minimum stock level', default: 0 })
  @IsInt()
  @Min(0)
  @IsOptional()
  minStockLevel?: number;

  @ApiPropertyOptional({ description: 'Maximum stock level' })
  @IsInt()
  @Min(0)
  @IsOptional()
  maxStockLevel?: number;

  @ApiPropertyOptional({ description: 'Expiry date', example: '2025-12-31' })
  @IsDateString()
  @IsOptional()
  expiryDate?: string;

  @ApiPropertyOptional({ description: 'Batch/Lot number' })
  @IsString()
  @IsOptional()
  batchNumber?: string;

  @ApiPropertyOptional({ description: 'Manufacturer name (legacy field)' })
  @IsString()
  @IsOptional()
  manufacturer?: string;

  @ApiPropertyOptional({
    description: 'Product status',
    enum: ProductStatus,
    default: ProductStatus.ACTIVE,
  })
  @IsEnum(ProductStatus)
  @IsOptional()
  status?: ProductStatus;

  // Medical identifiers
  @ApiPropertyOptional({ description: 'Global Trade Item Number (GTIN)' })
  @IsString()
  @IsOptional()
  gtin?: string;

  @ApiPropertyOptional({ description: 'National Drug Code (NDC)' })
  @IsString()
  @IsOptional()
  ndc?: string;

  @ApiPropertyOptional({ description: 'Unique Device Identifier (UDI)' })
  @IsString()
  @IsOptional()
  udi?: string;

  @ApiPropertyOptional({ description: 'Serial number' })
  @IsString()
  @IsOptional()
  serialNumber?: string;

  // Relationship IDs (optional - can be resolved from names)
  @ApiPropertyOptional({ description: 'Brand ID' })
  @IsString()
  @IsOptional()
  brandId?: string;

  @ApiPropertyOptional({ description: 'Manufacturer ID' })
  @IsString()
  @IsOptional()
  manufacturerId?: string;

  @ApiPropertyOptional({ description: 'Category ID' })
  @IsString()
  @IsOptional()
  categoryId?: string;

  @ApiPropertyOptional({ description: 'Unit of Measure ID' })
  @IsString()
  @IsOptional()
  unitOfMeasureId?: string;

  // Account IDs (for financial tracking)
  @ApiPropertyOptional({ description: 'Sales Account ID (for revenue tracking)' })
  @IsString()
  @IsOptional()
  salesAccountId?: string;

  @ApiPropertyOptional({ description: 'Purchase Account ID (for COGS/expense tracking)' })
  @IsString()
  @IsOptional()
  purchaseAccountId?: string;

  @ApiPropertyOptional({ description: 'Inventory Account ID (for asset tracking)' })
  @IsString()
  @IsOptional()
  inventoryAccountId?: string;

  @ApiPropertyOptional({
    description: 'Inventory costing method',
    enum: CostingMethod,
    default: CostingMethod.FEFO,
  })
  @IsEnum(CostingMethod)
  @IsOptional()
  costingMethod?: CostingMethod;
}
