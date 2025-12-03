import {
  IsString,
  IsOptional,
  IsEmail,
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  MinLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { CustomerStatus } from '@prisma/client';

export class CreateCustomerDto {
  @ApiProperty({
    description: 'Display name (unique identifier)',
    example: 'City General Hospital',
  })
  @IsString()
  @IsNotEmpty({ message: 'Display name is required' })
  @MinLength(1, { message: 'Display name cannot be empty' })
  displayName: string;

  @ApiPropertyOptional({
    description: 'Salutation',
    example: 'Mr',
    enum: ['Mr', 'Mrs', 'Ms', 'Dr', 'Prof'],
  })
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsString({ message: 'Salutation must be a string' })
  @IsOptional()
  salutation?: string;

  @ApiPropertyOptional({ description: 'First name of primary contact', example: 'John' })
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsString()
  @IsOptional()
  firstName?: string;

  @ApiPropertyOptional({ description: 'Last name of primary contact', example: 'Smith' })
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsString()
  @IsOptional()
  lastName?: string;

  @ApiPropertyOptional({ description: 'Company name', example: 'City General Hospital' })
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsString()
  @IsOptional()
  companyName?: string;

  @ApiPropertyOptional({ description: 'Company ID/Tax ID', example: 'TAX-123456' })
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsString()
  @IsOptional()
  companyId?: string;

  @ApiPropertyOptional({ description: 'Email address', example: 'contact@customer.com' })
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsEmail({}, { message: 'Please provide a valid email address' })
  @IsOptional()
  email?: string;

  @ApiPropertyOptional({ description: 'Work phone number', example: '+1-555-123-4567' })
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsString()
  @IsOptional()
  workPhone?: string;

  @ApiPropertyOptional({ description: 'Mobile phone number', example: '+1-555-987-6543' })
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsString()
  @IsOptional()
  mobilePhone?: string;

  @ApiPropertyOptional({ description: 'Currency code (ISO 4217)', example: 'USD', default: 'USD' })
  @IsString()
  @IsOptional()
  currency?: string;

  @ApiPropertyOptional({ description: 'Payment terms', example: 'Due on Receipt' })
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsString()
  @IsOptional()
  paymentTerms?: string;

  @ApiPropertyOptional({ description: 'Tax rate ID (reference to tax configuration)' })
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsString()
  @IsOptional()
  taxRateId?: string;

  @ApiPropertyOptional({ description: 'Language preference', example: 'en', default: 'en' })
  @IsString({ message: 'Language must be a string' })
  @IsOptional()
  language?: string;

  @ApiPropertyOptional({ description: 'Enable customer portal access', default: false })
  @IsBoolean()
  @IsOptional()
  portalEnabled?: boolean;

  @ApiPropertyOptional({
    description: 'Customer status',
    enum: CustomerStatus,
    default: CustomerStatus.ACTIVE,
  })
  @IsEnum(CustomerStatus)
  @IsOptional()
  status?: CustomerStatus;

  @ApiPropertyOptional({ description: 'Notes/Remarks' })
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsString()
  @IsOptional()
  notes?: string;

  // Legacy fields for backward compatibility
  @ApiPropertyOptional({ description: 'Legacy: Name field (use displayName instead)' })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional({ description: 'Legacy: Contact person (use firstName/lastName instead)' })
  @IsString()
  @IsOptional()
  contactPerson?: string;

  @ApiPropertyOptional({ description: 'Legacy: Phone (use workPhone/mobilePhone instead)' })
  @IsString()
  @IsOptional()
  phone?: string;

  @ApiPropertyOptional({ description: 'Legacy: Address (use addresses relation instead)' })
  @IsString()
  @IsOptional()
  address?: string;
}
