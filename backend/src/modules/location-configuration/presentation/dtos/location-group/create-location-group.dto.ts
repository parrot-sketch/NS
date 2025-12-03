import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsEnum, IsBoolean, IsOptional } from 'class-validator';
import { LocationGroupType } from '@prisma/client';

export class CreateLocationGroupDto {
  @ApiProperty({ description: 'Group name', example: 'Hospital A' })
  @IsString()
  name!: string;

  @ApiProperty({ description: 'Unique group code', example: 'HOSP-A' })
  @IsString()
  code!: string;

  @ApiPropertyOptional({ description: 'Group description' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ description: 'Group type', enum: LocationGroupType })
  @IsEnum(LocationGroupType)
  type!: LocationGroupType;

  @ApiPropertyOptional({ description: 'Parent group ID (for hierarchy)' })
  @IsOptional()
  @IsString()
  parentGroupId?: string;

  @ApiPropertyOptional({ description: 'Is group active', default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
