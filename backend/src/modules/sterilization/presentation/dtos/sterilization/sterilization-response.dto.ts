import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { SterilizationMethod, SterilizationStatus } from '@prisma/client';

export class SterilizationEventResponseDto {
  @ApiProperty({ description: 'Event ID' })
  id!: string;

  @ApiProperty({ description: 'Product ID' })
  productId!: string;

  @ApiProperty({ description: 'Product name' })
  productName!: string;

  @ApiProperty({ description: 'Product SKU' })
  productSku!: string;

  @ApiProperty({ description: 'Lot ID' })
  lotId!: string;

  @ApiProperty({ description: 'Lot number' })
  lotNumber!: string;

  @ApiProperty({ description: 'Location ID' })
  locationId!: string;

  @ApiProperty({ description: 'Location name' })
  locationName!: string;

  @ApiProperty({ description: 'Sterilization method', enum: SterilizationMethod })
  method!: SterilizationMethod;

  @ApiProperty({ description: 'Sterilized at' })
  sterilizedAt!: Date;

  @ApiPropertyOptional({ description: 'Next due date/time' })
  nextDueAt?: Date | null;

  @ApiPropertyOptional({ description: 'Technician ID' })
  technicianId?: string | null;

  @ApiPropertyOptional({ description: 'Technician name' })
  technicianName?: string | null;

  @ApiPropertyOptional({ description: 'Notes' })
  notes?: string | null;

  @ApiProperty({ description: 'Lot sterilization status', enum: SterilizationStatus })
  lotStatus!: SterilizationStatus;

  @ApiPropertyOptional({ description: 'Lot last sterilized timestamp' })
  lotLastSterilizedAt?: Date | null;

  @ApiProperty({ description: 'Created at' })
  createdAt!: Date;

  @ApiProperty({ description: 'Updated at' })
  updatedAt!: Date;
}

export class SterilizationEventListResponseDto {
  @ApiProperty({ type: [SterilizationEventResponseDto], description: 'Events list' })
  items!: SterilizationEventResponseDto[];

  @ApiProperty()
  total!: number;

  @ApiProperty()
  page!: number;

  @ApiProperty()
  limit!: number;

  @ApiProperty()
  totalPages!: number;
}
