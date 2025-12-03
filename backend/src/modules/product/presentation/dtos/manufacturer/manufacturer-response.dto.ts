import { ManufacturerStatus } from '@prisma/client';

export class ManufacturerResponseDto {
  id!: string;
  name!: string;
  code?: string | null;
  legalName?: string | null;
  description?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  zipCode?: string | null;
  taxId?: string | null;
  registrationNumber?: string | null;
  fdaRegistrationNumber?: string | null;
  complianceStatus?: string | null;
  status!: ManufacturerStatus;
  createdAt!: Date;
  updatedAt!: Date;
}

export class ManufacturerListResponseDto {
  items!: ManufacturerResponseDto[];
  total!: number;
  page!: number;
  limit!: number;
  totalPages!: number;
}
