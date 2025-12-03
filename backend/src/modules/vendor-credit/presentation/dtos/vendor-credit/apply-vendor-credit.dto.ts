import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsString, IsNotEmpty, IsNumber, Min } from 'class-validator';

export class ApplyVendorCreditDto {
  @ApiProperty({ description: 'Bill ID to apply this credit to', example: 'uuid' })
  @IsString()
  @IsNotEmpty()
  billId!: string;

  @ApiProperty({ description: 'Amount of credit to apply to the bill', example: 100.0, minimum: 0.01 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01)
  amount!: number;
}



