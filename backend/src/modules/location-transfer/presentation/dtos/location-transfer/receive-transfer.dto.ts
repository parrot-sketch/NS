import { IsString, IsOptional, IsDateString, IsArray, ValidateNested, IsInt, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ReceiveTransferItemDto {
  @ApiProperty({ description: 'Transfer item ID', example: 'uuid' })
  @IsString()
  transferItemId!: string;

  @ApiProperty({
    description: 'Quantity received (can be less than requested for partial receipt)',
    example: 10,
    minimum: 0,
  })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  receivedQuantity!: number;

  @ApiPropertyOptional({
    description: 'Lot receipts (if lot-level tracking)',
    type: 'array',
    items: {
      type: 'object',
      properties: {
        transferItemLotId: { type: 'string' },
        receivedQuantity: { type: 'number' },
      },
    },
  })
  @IsArray()
  @IsOptional()
  lots?: Array<{
    transferItemLotId: string;
    receivedQuantity: number;
  }>;
}

export class ReceiveTransferDto {
  @ApiProperty({ description: 'Received date (ISO string)' })
  @IsDateString()
  receivedDate!: string;

  @ApiProperty({
    description: 'Items received',
    type: [ReceiveTransferItemDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ReceiveTransferItemDto)
  items!: ReceiveTransferItemDto[];

  @ApiPropertyOptional({ description: 'Receipt notes' })
  @IsString()
  @IsOptional()
  receivedNotes?: string;
}









