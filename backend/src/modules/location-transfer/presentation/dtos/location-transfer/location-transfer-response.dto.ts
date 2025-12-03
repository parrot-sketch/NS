import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TransferStatus } from '@prisma/client';

export class LocationTransferItemLotResponseDto {
  @ApiProperty({ description: 'Transfer item lot ID' })
  id!: string;

  @ApiProperty({ description: 'Lot ID' })
  lotId!: string;

  @ApiProperty({ description: 'Lot number' })
  lotNumber!: string;

  @ApiProperty({ description: 'Quantity from this lot' })
  quantity!: number;

  @ApiProperty({ description: 'Received quantity from this lot' })
  receivedQuantity!: number;
}

export class LocationTransferItemResponseDto {
  @ApiProperty({ description: 'Transfer item ID' })
  id!: string;

  @ApiProperty({ description: 'Product ID' })
  productId!: string;

  @ApiProperty({ description: 'Product name' })
  productName!: string;

  @ApiProperty({ description: 'Product SKU' })
  productSku!: string;

  @ApiProperty({ description: 'Quantity to transfer' })
  quantity!: number;

  @ApiProperty({ description: 'Quantity received' })
  receivedQuantity!: number;

  @ApiPropertyOptional({ description: 'Unit cost' })
  unitCost?: number;

  @ApiPropertyOptional({ description: 'Total cost' })
  totalCost?: number;

  @ApiPropertyOptional({ description: 'Item notes' })
  notes?: string;

  @ApiProperty({ description: 'Lot items', type: [LocationTransferItemLotResponseDto] })
  lotItems!: LocationTransferItemLotResponseDto[];

  @ApiProperty({ description: 'Created at' })
  createdAt!: Date;

  @ApiProperty({ description: 'Updated at' })
  updatedAt!: Date;
}

export class LocationTransferResponseDto {
  @ApiProperty({ description: 'Transfer ID' })
  id!: string;

  @ApiProperty({ description: 'Transfer number' })
  transferNumber!: string;

  @ApiProperty({ description: 'Source location ID' })
  sourceLocationId!: string;

  @ApiProperty({ description: 'Source location name' })
  sourceLocationName!: string;

  @ApiProperty({ description: 'Destination location ID' })
  destinationLocationId!: string;

  @ApiProperty({ description: 'Destination location name' })
  destinationLocationName!: string;

  @ApiProperty({ description: 'Transfer status', enum: TransferStatus })
  status!: TransferStatus;

  @ApiProperty({ description: 'Requested date' })
  requestedDate!: Date;

  @ApiProperty({ description: 'Requested by user ID' })
  requestedById!: string;

  @ApiProperty({ description: 'Requested by user name' })
  requestedByName!: string;

  @ApiPropertyOptional({ description: 'Request reason' })
  requestReason?: string;

  @ApiPropertyOptional({ description: 'Request notes' })
  requestNotes?: string;

  @ApiProperty({ description: 'Requires approval' })
  requiresApproval!: boolean;

  @ApiPropertyOptional({ description: 'Approved date' })
  approvedDate?: Date;

  @ApiPropertyOptional({ description: 'Approved by user ID' })
  approvedById?: string;

  @ApiPropertyOptional({ description: 'Approved by user name' })
  approvedByName?: string;

  @ApiPropertyOptional({ description: 'Approval notes' })
  approvalNotes?: string;

  @ApiPropertyOptional({ description: 'Rejected reason' })
  rejectedReason?: string;

  @ApiPropertyOptional({ description: 'Shipped date' })
  shippedDate?: Date;

  @ApiPropertyOptional({ description: 'Shipped by user ID' })
  shippedById?: string;

  @ApiPropertyOptional({ description: 'Shipped by user name' })
  shippedByName?: string;

  @ApiPropertyOptional({ description: 'Received date' })
  receivedDate?: Date;

  @ApiPropertyOptional({ description: 'Received by user ID' })
  receivedById?: string;

  @ApiPropertyOptional({ description: 'Received by user name' })
  receivedByName?: string;

  @ApiPropertyOptional({ description: 'Received notes' })
  receivedNotes?: string;

  @ApiPropertyOptional({ description: 'Tracking number' })
  trackingNumber?: string;

  @ApiPropertyOptional({ description: 'Carrier' })
  carrier?: string;

  @ApiPropertyOptional({ description: 'Estimated arrival date' })
  estimatedArrival?: Date;

  @ApiPropertyOptional({ description: 'Internal notes' })
  internalNotes?: string;

  @ApiProperty({ description: 'Transfer items', type: [LocationTransferItemResponseDto] })
  items!: LocationTransferItemResponseDto[];

  @ApiProperty({ description: 'Created at' })
  createdAt!: Date;

  @ApiProperty({ description: 'Updated at' })
  updatedAt!: Date;
}

export class LocationTransferListResponseDto {
  @ApiProperty({ description: 'Transfers', type: [LocationTransferResponseDto] })
  data!: LocationTransferResponseDto[];

  @ApiProperty({ description: 'Total count' })
  total!: number;

  @ApiProperty({ description: 'Current page' })
  page!: number;

  @ApiProperty({ description: 'Items per page' })
  limit!: number;

  @ApiProperty({ description: 'Total pages' })
  totalPages!: number;
}









