import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsOptional, IsBoolean } from 'class-validator';

export class SubmitInvoiceDto {
  @ApiProperty({
    description: 'Invoice ID to submit to ETIMS',
    example: 'uuid',
  })
  @IsString()
  invoiceId!: string;

  @ApiPropertyOptional({
    description: 'Force resubmission even if already submitted',
    default: false,
  })
  @IsBoolean()
  @IsOptional()
  force?: boolean;
}

