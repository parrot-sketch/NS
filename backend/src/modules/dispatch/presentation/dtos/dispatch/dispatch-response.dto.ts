import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { DispatchStatus } from '@prisma/client';

export class DispatchItemResponseDto {
  @ApiProperty({ description: 'Dispatch item ID' })
  id!: string;

  @ApiProperty({ description: 'Product ID' })
  productId!: string;

  @ApiProperty({ description: 'Product name' })
  productName!: string;

  @ApiProperty({ description: 'Product SKU' })
  productSku!: string;

  @ApiPropertyOptional({ description: 'Location ID for this item' })
  locationId?: string;

  @ApiPropertyOptional({ description: 'Location name for this item' })
  locationName?: string;

  @ApiProperty({ description: 'Quantity dispatched' })
  quantity!: number;

  @ApiProperty({ description: 'Unit price' })
  unitPrice!: number;

  @ApiPropertyOptional({ description: 'Unit cost (COGS per unit)' })
  unitCost?: number;

  @ApiPropertyOptional({ description: 'Total cost (COGS)' })
  totalCost?: number;

  @ApiPropertyOptional({ description: 'Costing method used' })
  costingMethod?: string;

  @ApiPropertyOptional({ description: 'Item description' })
  description?: string;

  @ApiProperty({ description: 'Created at' })
  createdAt!: Date;
}

export class DispatchResponseDto {
  @ApiProperty({ description: 'Dispatch ID' })
  id!: string;

  @ApiProperty({ description: 'Dispatch number' })
  dispatchNumber!: string;

  @ApiProperty({ description: 'Sales Order ID' })
  salesOrderId!: string;

  @ApiProperty({ description: 'Sales Order number' })
  salesOrderNumber!: string;

  @ApiProperty({ description: 'Source location ID' })
  sourceLocationId!: string;

  @ApiPropertyOptional({ description: 'Source location name' })
  sourceLocationName?: string;

  @ApiProperty({ description: 'Customer ID' })
  customerId!: string;

  @ApiProperty({ description: 'Customer name' })
  customerName!: string;

  @ApiProperty({ description: 'Dispatch status', enum: DispatchStatus })
  status!: DispatchStatus;

  @ApiPropertyOptional({ description: 'Dispatch date' })
  dispatchDate?: Date;

  @ApiPropertyOptional({ description: 'Shipped date' })
  shippedDate?: Date;

  @ApiPropertyOptional({ description: 'Delivered date' })
  deliveredDate?: Date;

  @ApiPropertyOptional({ description: 'Carrier name' })
  carrier?: string;

  @ApiPropertyOptional({ description: 'Tracking number' })
  trackingNumber?: string;

  @ApiPropertyOptional({ description: 'Shipping method' })
  shippingMethod?: string;

  @ApiPropertyOptional({ description: 'Shipping cost' })
  shippingCost?: number;

  @ApiPropertyOptional({ description: 'Delivery address' })
  deliveryAddress?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Delivery contact person' })
  deliveryContact?: string;

  @ApiPropertyOptional({ description: 'Delivery phone' })
  deliveryPhone?: string;

  @ApiPropertyOptional({ description: 'Notes' })
  notes?: string;

  @ApiPropertyOptional({ description: 'Internal notes' })
  internalNotes?: string;

  @ApiProperty({ description: 'Created by user ID' })
  createdById!: string;

  @ApiProperty({ description: 'Created by user name' })
  createdByName!: string;

  @ApiProperty({ description: 'Created at' })
  createdAt!: Date;

  @ApiProperty({ description: 'Updated at' })
  updatedAt!: Date;

  @ApiProperty({ description: 'Dispatch items', type: [DispatchItemResponseDto] })
  items!: DispatchItemResponseDto[];
}

export class DispatchListResponseDto {
  @ApiProperty({ description: 'List of dispatches', type: [DispatchResponseDto] })
  items!: DispatchResponseDto[];

  @ApiProperty({ description: 'Total count' })
  total!: number;

  @ApiProperty({ description: 'Current page' })
  page!: number;

  @ApiProperty({ description: 'Items per page' })
  limit!: number;

  @ApiProperty({ description: 'Total pages' })
  totalPages!: number;
}
