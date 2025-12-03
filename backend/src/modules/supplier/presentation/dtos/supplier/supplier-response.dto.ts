import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { SupplierStatus } from '@prisma/client';

export class SupplierResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  displayName!: string;

  @ApiPropertyOptional()
  salutation?: string | null;

  @ApiPropertyOptional()
  firstName?: string | null;

  @ApiPropertyOptional()
  lastName?: string | null;

  @ApiPropertyOptional()
  companyName?: string | null;

  @ApiPropertyOptional()
  companyId?: string | null;

  @ApiPropertyOptional()
  email?: string | null;

  @ApiPropertyOptional()
  workPhone?: string | null;

  @ApiPropertyOptional()
  mobilePhone?: string | null;

  @ApiPropertyOptional()
  currency?: string | null;

  @ApiPropertyOptional()
  paymentTerms?: string | null;

  @ApiPropertyOptional()
  taxRateId?: string | null;

  @ApiPropertyOptional()
  language?: string | null;

  @ApiProperty()
  portalEnabled!: boolean;

  @ApiProperty({ enum: SupplierStatus })
  status!: SupplierStatus;

  @ApiPropertyOptional()
  rating?: number | null;

  @ApiPropertyOptional()
  notes?: string | null;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;

  // Legacy fields
  @ApiPropertyOptional()
  name?: string | null;

  @ApiPropertyOptional()
  contactPerson?: string | null;

  @ApiPropertyOptional()
  phone?: string | null;

  @ApiPropertyOptional()
  address?: string | null;
}

export class SupplierListResponseDto {
  @ApiProperty({ type: [SupplierResponseDto] })
  items!: SupplierResponseDto[];

  @ApiProperty()
  total!: number;

  @ApiProperty()
  page!: number;

  @ApiProperty()
  limit!: number;

  @ApiProperty()
  totalPages!: number;
}
