import { CategoryStatus } from '@prisma/client';

export class CategoryResponseDto {
  id!: string;
  name!: string;
  code?: string | null;
  description?: string | null;
  parentId?: string | null;
  displayOrder!: number;
  status!: CategoryStatus;
  createdAt!: Date;
  updatedAt!: Date;
  children?: CategoryResponseDto[];
}

export class CategoryListResponseDto {
  items!: CategoryResponseDto[];
  total!: number;
  page!: number;
  limit!: number;
  totalPages!: number;
}
