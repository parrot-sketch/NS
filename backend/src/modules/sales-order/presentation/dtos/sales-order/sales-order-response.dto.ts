import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { SalesOrderStatus } from '@prisma/client';

export class SalesOrderItemResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  productId!: string;

  @ApiPropertyOptional()
  product?: {
    id: string;
    name: string;
    sku: string;
    unitPrice: number;
  } | null;

  @ApiProperty()
  quantity!: number;

  @ApiProperty()
  unitPrice!: number;

  @ApiPropertyOptional()
  discount?: number | null;

  @ApiPropertyOptional()
  taxRate?: number | null;

  @ApiProperty()
  totalPrice!: number;

  @ApiPropertyOptional()
  description?: string | null;

  @ApiProperty()
  createdAt!: Date;
}

export class SalesOrderResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  orderNumber!: string;

  @ApiProperty()
  customerId!: string;

  @ApiPropertyOptional()
  customer?: {
    id: string;
    displayName: string;
    companyName?: string | null;
    email?: string | null;
  } | null;

  @ApiPropertyOptional()
  fulfillmentLocationId?: string | null;

  @ApiPropertyOptional()
  fulfillmentLocation?: {
    id: string;
    name: string;
    code: string;
  } | null;

  @ApiProperty({ enum: SalesOrderStatus })
  status!: SalesOrderStatus;

  @ApiProperty()
  orderDate!: Date;

  @ApiPropertyOptional()
  expectedShipmentDate?: Date | null;

  @ApiPropertyOptional()
  referenceNumber?: string | null;

  @ApiPropertyOptional()
  paymentTerms?: string | null;

  @ApiPropertyOptional()
  deliveryMethod?: string | null;

  @ApiPropertyOptional()
  salesperson?: string | null;

  @ApiProperty()
  subtotal!: number;

  @ApiPropertyOptional()
  discount?: number | null;

  @ApiPropertyOptional()
  shippingCharges?: number | null;

  @ApiPropertyOptional()
  adjustment?: number | null;

  @ApiProperty()
  totalAmount!: number;

  @ApiPropertyOptional()
  customerNotes?: string | null;

  @ApiPropertyOptional()
  termsConditions?: string | null;

  @ApiPropertyOptional()
  notes?: string | null;

  @ApiProperty()
  createdById!: string;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;

  @ApiProperty({ type: [SalesOrderItemResponseDto] })
  items!: SalesOrderItemResponseDto[];
}

export class SalesOrderListResponseDto {
  @ApiProperty({ type: [SalesOrderResponseDto] })
  items!: SalesOrderResponseDto[];

  @ApiProperty()
  total!: number;

  @ApiProperty()
  page!: number;

  @ApiProperty()
  limit!: number;

  @ApiProperty()
  totalPages!: number;
}
