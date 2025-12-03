import { IsString, IsOptional, IsDateString } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class ShipTransferDto {
  @ApiPropertyOptional({ description: 'Tracking number' })
  @IsString()
  @IsOptional()
  trackingNumber?: string;

  @ApiPropertyOptional({ description: 'Carrier name' })
  @IsString()
  @IsOptional()
  carrier?: string;

  @ApiPropertyOptional({ description: 'Shipped date (ISO string)' })
  @IsDateString()
  @IsOptional()
  shippedDate?: string;

  @ApiPropertyOptional({ description: 'Estimated arrival date (ISO string)' })
  @IsDateString()
  @IsOptional()
  estimatedArrival?: string;
}









