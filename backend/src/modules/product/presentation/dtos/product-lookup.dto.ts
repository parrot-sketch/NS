import { IsOptional, IsString } from 'class-validator';

export class ProductLookupDto {
  @IsOptional()
  @IsString()
  gtin?: string;

  @IsOptional()
  @IsString()
  ndc?: string;

  @IsOptional()
  @IsString()
  udi?: string;
}
