import {
  IsString,
  IsOptional,
  IsEmail,
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsDateString,
  IsArray,
  ValidateNested,
  IsObject,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { Gender } from '@prisma/client';

class AddressDto {
  @ApiPropertyOptional({ description: 'Street address', example: '123 Main St' })
  @IsString()
  @IsOptional()
  street?: string;

  @ApiPropertyOptional({ description: 'City', example: 'Nairobi' })
  @IsString()
  @IsOptional()
  city?: string;

  @ApiPropertyOptional({ description: 'State/Province', example: 'Nairobi County' })
  @IsString()
  @IsOptional()
  state?: string;

  @ApiPropertyOptional({ description: 'ZIP/Postal code', example: '00100' })
  @IsString()
  @IsOptional()
  zip?: string;

  @ApiPropertyOptional({ description: 'Country', example: 'Kenya' })
  @IsString()
  @IsOptional()
  country?: string;
}

class EmergencyContactDto {
  @ApiProperty({ description: 'Emergency contact name', example: 'Jane Doe' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({ description: 'Relationship to patient', example: 'Spouse' })
  @IsString()
  @IsNotEmpty()
  relationship: string;

  @ApiProperty({ description: 'Emergency contact phone', example: '+254712345678' })
  @IsString()
  @IsNotEmpty()
  phone: string;

  @ApiPropertyOptional({ description: 'Emergency contact email', example: 'jane@example.com' })
  @IsEmail()
  @IsOptional()
  email?: string;
}

class InsuranceInfoDto {
  @ApiPropertyOptional({ description: 'Insurance provider', example: 'NHIF' })
  @IsString()
  @IsOptional()
  provider?: string;

  @ApiPropertyOptional({ description: 'Policy number', example: 'NHIF-123456' })
  @IsString()
  @IsOptional()
  policyNumber?: string;

  @ApiPropertyOptional({ description: 'Group number', example: 'GRP-001' })
  @IsString()
  @IsOptional()
  groupNumber?: string;

  @ApiPropertyOptional({ description: 'Policy expiry date', example: '2025-12-31' })
  @IsDateString()
  @IsOptional()
  expiryDate?: string;
}

export class CreatePatientDto {
  @ApiProperty({ description: 'First name', example: 'John' })
  @IsString()
  @IsNotEmpty({ message: 'First name is required' })
  firstName: string;

  @ApiProperty({ description: 'Last name', example: 'Doe' })
  @IsString()
  @IsNotEmpty({ message: 'Last name is required' })
  lastName: string;

  @ApiProperty({ description: 'Date of birth', example: '1990-01-15' })
  @IsDateString({}, { message: 'Please provide a valid date of birth' })
  @IsNotEmpty({ message: 'Date of birth is required' })
  dateOfBirth: string;

  @ApiProperty({ description: 'Gender', enum: Gender, example: Gender.MALE })
  @IsEnum(Gender, { message: 'Please provide a valid gender' })
  @IsNotEmpty({ message: 'Gender is required' })
  gender: Gender;

  @ApiPropertyOptional({ description: 'Phone number', example: '+254712345678' })
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsString()
  @IsOptional()
  phone?: string;

  @ApiPropertyOptional({ description: 'Email address', example: 'john.doe@example.com' })
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsEmail({}, { message: 'Please provide a valid email address' })
  @IsOptional()
  email?: string;

  @ApiPropertyOptional({ description: 'Address', type: AddressDto })
  @ValidateNested()
  @Type(() => AddressDto)
  @IsOptional()
  address?: AddressDto;

  @ApiPropertyOptional({ description: 'Emergency contact', type: EmergencyContactDto })
  @ValidateNested()
  @Type(() => EmergencyContactDto)
  @IsOptional()
  emergencyContact?: EmergencyContactDto;

  @ApiPropertyOptional({ description: 'Insurance information', type: InsuranceInfoDto })
  @ValidateNested()
  @Type(() => InsuranceInfoDto)
  @IsOptional()
  insuranceInfo?: InsuranceInfoDto;

  @ApiPropertyOptional({ description: 'Medical history summary (JSON)', example: { conditions: ['Hypertension'], surgeries: [] } })
  @IsObject()
  @IsOptional()
  medicalHistory?: Record<string, any>;

  @ApiPropertyOptional({ description: 'Allergies', example: ['Penicillin', 'Peanuts'], type: [String] })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  allergies?: string[];

  @ApiPropertyOptional({ description: 'Blood group', example: 'O+' })
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsString()
  @IsOptional()
  bloodGroup?: string;

  @ApiPropertyOptional({ description: 'Patient active status', default: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean = true;
}

