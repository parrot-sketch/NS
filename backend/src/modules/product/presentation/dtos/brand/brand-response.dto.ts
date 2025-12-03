import { BrandStatus } from '@prisma/client';

export class BrandResponseDto {
  id!: string;
  name!: string;
  code?: string | null;
  description?: string | null;
  logo?: string | null;
  website?: string | null;
  country?: string | null;
  status!: BrandStatus;
  createdAt!: Date;
  updatedAt!: Date;
}

export class BrandListResponseDto {
  items!: BrandResponseDto[];
  total!: number;
  page!: number;
  limit!: number;
  totalPages!: number;
}
