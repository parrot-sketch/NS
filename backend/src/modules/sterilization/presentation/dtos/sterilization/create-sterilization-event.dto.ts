import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { SterilizationMethod } from '@prisma/client';
import { IsUUID, IsEnum, IsOptional, IsISO8601, IsString } from 'class-validator';

export class CreateSterilizationEventDto {
  @ApiProperty({ description: 'Inventory lot ID being sterilized' })
  @IsUUID()
  lotId!: string;

  @ApiPropertyOptional({ description: 'Product ID (validated against lot)' })
  @IsUUID()
  @IsOptional()
  productId?: string;

  @ApiPropertyOptional({ description: 'Location ID where sterilization occurred' })
  @IsUUID()
  @IsOptional()
  locationId?: string;

  @ApiProperty({ description: 'Sterilization method', enum: SterilizationMethod })
  @IsEnum(SterilizationMethod)
  method!: SterilizationMethod;

  @ApiPropertyOptional({ description: 'When the sterilization happened (ISO 8601)' })
  @IsISO8601()
  @IsOptional()
  sterilizedAt?: string;

  @ApiPropertyOptional({ description: 'Next due date for sterilization (ISO 8601)' })
  @IsISO8601()
  @IsOptional()
  nextDueAt?: string;

  @ApiPropertyOptional({ description: 'Additional notes' })
  @IsString()
  @IsOptional()
  notes?: string;
}
