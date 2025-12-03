import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsEnum, IsInt, Min, IsDateString } from 'class-validator';
import { Type } from 'class-transformer';
import { PaymentMethod } from '@prisma/client';

export class PaymentQueryDto {
  @ApiPropertyOptional({ description: 'Page number', example: 1, minimum: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  page?: number = 1;

  @ApiPropertyOptional({ description: 'Items per page', example: 20, minimum: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  limit?: number = 20;

  @ApiPropertyOptional({ description: 'Search by payment number or reference number' })
  @IsString()
  @IsOptional()
  search?: string;

  @ApiPropertyOptional({ enum: PaymentMethod, description: 'Filter by payment method' })
  @IsEnum(PaymentMethod)
  @IsOptional()
  paymentMethod?: PaymentMethod;

  @ApiPropertyOptional({ description: 'Filter by bill ID' })
  @IsString()
  @IsOptional()
  billId?: string;

  @ApiPropertyOptional({ description: 'Filter by payment date (from)' })
  @IsDateString()
  @IsOptional()
  paymentDateFrom?: string;

  @ApiPropertyOptional({ description: 'Filter by payment date (to)' })
  @IsDateString()
  @IsOptional()
  paymentDateTo?: string;

  @ApiPropertyOptional({ description: 'Sort by field', example: 'paymentDate' })
  @IsString()
  @IsOptional()
  sortBy?: string = 'paymentDate';

  @ApiPropertyOptional({ enum: ['asc', 'desc'], description: 'Sort order' })
  @IsString()
  @IsOptional()
  sortOrder?: 'asc' | 'desc' = 'desc';
}
