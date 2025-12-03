import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ReceiveStatus } from '@prisma/client';

export class PurchaseReceiveItemResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  receiveId!: string;

  @ApiProperty()
  orderItemId!: string;

  @ApiPropertyOptional()
  orderItem?: {
    id: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
  } | null;

  @ApiProperty()
  productId!: string;

  @ApiPropertyOptional()
  product?: {
    id: string;
    name: string;
    sku: string;
  } | null;

  @ApiProperty()
  quantityOrdered!: number;

  @ApiProperty()
  quantityReceived!: number;

  @ApiProperty()
  unitPrice!: number;

  @ApiProperty()
  createdAt!: Date;
}

export class PurchaseReceiveResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  receiveNumber!: string;

  @ApiProperty()
  orderId!: string;

  @ApiPropertyOptional()
  order?: {
    id: string;
    orderNumber: string;
    status: string;
    totalAmount: number;
  } | null;

  @ApiProperty({ enum: ReceiveStatus })
  status!: ReceiveStatus;

  @ApiProperty()
  receiveDate!: Date;

  @ApiPropertyOptional()
  notes?: string | null;

  @ApiProperty()
  createdById!: string;

  @ApiPropertyOptional()
  createdBy?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  } | null;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;

  @ApiProperty({ type: [PurchaseReceiveItemResponseDto] })
  items!: PurchaseReceiveItemResponseDto[];
}

export class PurchaseReceiveListResponseDto {
  @ApiProperty({ type: [PurchaseReceiveResponseDto] })
  items!: PurchaseReceiveResponseDto[];

  @ApiProperty()
  total!: number;

  @ApiProperty()
  page!: number;

  @ApiProperty()
  limit!: number;

  @ApiProperty()
  totalPages!: number;
}
