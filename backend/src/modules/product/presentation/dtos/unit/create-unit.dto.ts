import { IsBoolean, IsEnum, IsNumber, IsOptional, IsString, MaxLength } from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { UnitType } from '@prisma/client';

export class CreateUnitDto {
  @IsString()
  @MaxLength(100)
  name!: string;

  @IsString()
  @MaxLength(20)
  code!: string;

  @IsOptional()
  @IsString()
  @MaxLength(10)
  symbol?: string;

  @IsEnum(UnitType)
  type!: UnitType;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  baseUnit?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  conversionFactor?: number;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  description?: string;

  @IsOptional()
  @Transform(({ value }) => {
    if (value === undefined || value === null || value === '') {
      return undefined;
    }
    if (typeof value === 'boolean') {
      return value;
    }
    return value === 'true';
  })
  @IsBoolean()
  isActive?: boolean;
}
