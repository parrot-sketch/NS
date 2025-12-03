import { UnitType } from '@prisma/client';

export class UnitResponseDto {
  id!: string;
  name!: string;
  code!: string;
  symbol?: string | null;
  type!: UnitType;
  baseUnit?: string | null;
  conversionFactor?: number | null;
  description?: string | null;
  isActive!: boolean;
  createdAt!: Date;
  updatedAt!: Date;
}

export class UnitListResponseDto {
  items!: UnitResponseDto[];
  total!: number;
  page!: number;
  limit!: number;
  totalPages!: number;
}
