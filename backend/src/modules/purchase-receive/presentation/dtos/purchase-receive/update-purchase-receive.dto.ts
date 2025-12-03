import { PartialType } from '@nestjs/swagger';
import { CreatePurchaseReceiveDto } from './create-purchase-receive.dto';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { ReceiveStatus } from '@prisma/client';

export class UpdatePurchaseReceiveDto extends PartialType(CreatePurchaseReceiveDto) {
  @ApiPropertyOptional({ enum: ReceiveStatus })
  @IsEnum(ReceiveStatus)
  @IsOptional()
  status?: ReceiveStatus;
}
