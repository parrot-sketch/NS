import { ProductStatus } from '@prisma/client';

export class ProductLookupResponseDto {
  id!: string;
  sku!: string;
  name!: string;
  description?: string | null;
  gtin?: string | null;
  ndc?: string | null;
  udi?: string | null;
  serialNumber?: string | null;
  batchNumber?: string | null;
  unitPrice!: string;
  stockQuantity!: number;
  minStockLevel!: number;
  maxStockLevel?: number | null;
  expiryDate?: Date | null;
  status!: ProductStatus;
  brand?: {
    id: string;
    name: string;
  } | null;
  manufacturer?: {
    id: string;
    name: string;
  } | null;
  category?: {
    id: string;
    name: string;
  } | null;
  unitOfMeasure?: {
    id: string;
    name: string;
    code: string;
  } | null;
  createdAt!: Date;
  updatedAt!: Date;
}
