import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Gender } from '@prisma/client';

export class PatientResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  patientNumber!: string;

  @ApiProperty()
  firstName!: string;

  @ApiProperty()
  lastName!: string;

  @ApiProperty()
  dateOfBirth!: Date;

  @ApiProperty({ enum: Gender })
  gender!: Gender;

  @ApiPropertyOptional()
  phone?: string | null;

  @ApiPropertyOptional()
  email?: string | null;

  @ApiPropertyOptional()
  address?: Record<string, any> | null;

  @ApiPropertyOptional()
  emergencyContact?: Record<string, any> | null;

  @ApiPropertyOptional()
  insuranceInfo?: Record<string, any> | null;

  @ApiPropertyOptional()
  medicalHistory?: Record<string, any> | null;

  @ApiPropertyOptional({ type: [String] })
  allergies?: string[];

  @ApiPropertyOptional()
  bloodGroup?: string | null;

  @ApiProperty()
  isActive!: boolean;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}

export class PatientListResponseDto {
  @ApiProperty({ type: [PatientResponseDto] })
  items!: PatientResponseDto[];

  @ApiProperty()
  total!: number;

  @ApiProperty()
  page!: number;

  @ApiProperty()
  limit!: number;

  @ApiProperty()
  totalPages!: number;
}

