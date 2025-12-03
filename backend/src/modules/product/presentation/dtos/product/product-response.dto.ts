import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ProductStatus, ProductCategory } from '@prisma/client';

export class ProductResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  sku!: string;

  @ApiProperty()
  name!: string;

  @ApiPropertyOptional()
  description?: string | null;

  @ApiPropertyOptional({ enum: ProductCategory })
  category!: ProductCategory;

  @ApiProperty()
  unit!: string;

  @ApiProperty()
  unitPrice!: number;

  @ApiProperty()
  stockQuantity!: number; // ⚠️ DEPRECATED: Use inventoryStatus instead

  @ApiProperty()
  trackInventory!: boolean;

  @ApiPropertyOptional()
  inventoryStatus?: {
    totalQuantity: number;
    totalAvailable: number;
    totalReserved: number;
    locations: Array<{
      locationId: string;
      locationName: string;
      quantity: number;
      availableQuantity: number;
      lots?: Array<{
        id: string;
        lotNumber: string;
        quantity: number;
        availableQuantity: number;
        reservedQuantity: number;
        expiryDate: string | null;
        receivedDate: string;
        receivedFrom: string | null;
        manufacturerLotNumber: string | null;
        serialNumbers: any;
        unitCost: number;
        totalCost: number;
      }>;
    }>;
  } | null;

  @ApiProperty()
  minStockLevel!: number;

  @ApiPropertyOptional()
  maxStockLevel?: number | null;

  @ApiPropertyOptional()
  expiryDate?: string | null;

  @ApiPropertyOptional()
  batchNumber?: string | null;

  @ApiProperty({ enum: ProductStatus })
  status!: ProductStatus;

  @ApiPropertyOptional()
  gtin?: string | null;

  @ApiPropertyOptional()
  ndc?: string | null;

  @ApiPropertyOptional()
  udi?: string | null;

  @ApiPropertyOptional()
  serialNumber?: string | null;

  @ApiProperty()
  createdById!: string;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;

  @ApiPropertyOptional()
  brand?: { id: string; name: string; code?: string | null } | null;

  @ApiPropertyOptional()
  manufacturer?: { id: string; name: string; code?: string | null } | null;

  @ApiPropertyOptional()
  categoryRelation?: { id: string; name: string; code?: string | null } | null;

  @ApiPropertyOptional()
  unitOfMeasure?: { id: string; name: string; code: string; symbol?: string | null } | null;

  @ApiPropertyOptional()
  salesAccount?: { id: string; code: string; name: string; type: string } | null;

  @ApiPropertyOptional()
  purchaseAccount?: { id: string; code: string; name: string; type: string } | null;

  @ApiPropertyOptional()
  inventoryAccount?: { id: string; code: string; name: string; type: string } | null;
}

export class ProductListResponseDto {
  @ApiProperty({ type: [ProductResponseDto] })
  items!: ProductResponseDto[];

  @ApiProperty()
  total!: number;

  @ApiProperty()
  page!: number;

  @ApiProperty()
  limit!: number;

  @ApiProperty()
  totalPages!: number;
}
