import { IsOptional, IsString, IsEnum, IsDateString, IsInt, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { TransferStatus } from '@prisma/client';

export class LocationTransferQueryDto {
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

  @ApiPropertyOptional({ description: 'Filter by source location ID' })
  @IsString()
  @IsOptional()
  sourceLocationId?: string;

  @ApiPropertyOptional({ description: 'Filter by destination location ID' })
  @IsString()
  @IsOptional()
  destinationLocationId?: string;

  @ApiPropertyOptional({ description: 'Filter by status', enum: TransferStatus })
  @IsEnum(TransferStatus)
  @IsOptional()
  status?: TransferStatus;

  @ApiPropertyOptional({ description: 'Filter by requested by user ID' })
  @IsString()
  @IsOptional()
  requestedById?: string;

  @ApiPropertyOptional({ description: 'Filter by transfer number' })
  @IsString()
  @IsOptional()
  transferNumber?: string;

  @ApiPropertyOptional({ description: 'Filter by date from (ISO string)' })
  @IsDateString()
  @IsOptional()
  dateFrom?: string;

  @ApiPropertyOptional({ description: 'Filter by date to (ISO string)' })
  @IsDateString()
  @IsOptional()
  dateTo?: string;

  @ApiPropertyOptional({ description: 'Search term (searches transfer number, notes)' })
  @IsString()
  @IsOptional()
  search?: string;

  @ApiPropertyOptional({ description: 'Sort by field', example: 'requestedDate' })
  @IsString()
  @IsOptional()
  sortBy?: string = 'requestedDate';

  @ApiPropertyOptional({ description: 'Sort order', enum: ['asc', 'desc'], example: 'desc' })
  @IsString()
  @IsOptional()
  sortOrder?: 'asc' | 'desc' = 'desc';
}









