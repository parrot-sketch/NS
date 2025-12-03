import { IsString, IsEnum, IsInt, Min, Max, IsOptional, MinLength } from 'class-validator';
import { Transform } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum ImageStyle {
  PRODUCT = 'product',
  LIFESTYLE = 'lifestyle',
  MINIMAL = 'minimal',
  PROFESSIONAL = 'professional',
}

export class GenerateImageDto {
  @ApiProperty({
    description: 'Prompt for image generation',
    example:
      'Professional product photography of Aspirin 100mg Tablets on white background, studio lighting, clean and minimal, high quality, commercial product photo',
  })
  @IsString()
  @MinLength(10, { message: 'Prompt must be at least 10 characters long' })
  prompt: string;

  @ApiPropertyOptional({
    description: 'Image style',
    enum: ImageStyle,
    default: ImageStyle.PRODUCT,
  })
  @Transform(({ value }) => {
    if (typeof value === 'string') {
      const lowerValue = value.toLowerCase();
      const styleMap: Record<string, ImageStyle> = {
        product: ImageStyle.PRODUCT,
        lifestyle: ImageStyle.LIFESTYLE,
        minimal: ImageStyle.MINIMAL,
        professional: ImageStyle.PROFESSIONAL,
      };
      return styleMap[lowerValue] || ImageStyle.PRODUCT;
    }
    return value;
  })
  @IsEnum(ImageStyle)
  @IsOptional()
  style?: ImageStyle = ImageStyle.PRODUCT;

  @ApiPropertyOptional({
    description: 'Number of images to generate (1-4)',
    minimum: 1,
    maximum: 4,
    default: 4,
  })
  @Transform(({ value }) => {
    const num = typeof value === 'string' ? parseInt(value, 10) : value;
    return isNaN(num) ? 4 : Math.min(Math.max(num, 1), 4);
  })
  @IsInt()
  @Min(1)
  @Max(4)
  @IsOptional()
  count?: number = 4;
}

export class GeneratedImageDto {
  @ApiProperty({
    description: 'URL of the generated image',
    example: 'https://example.com/generated-image.png',
  })
  url: string;

  @ApiProperty({
    description: 'Prompt used for generation',
  })
  prompt: string;

  @ApiProperty({
    description: 'Style used for generation',
    enum: ImageStyle,
  })
  style: string;
}

export class GenerateImageResponseDto {
  @ApiProperty({
    description: 'Generated images',
    type: [GeneratedImageDto],
  })
  images: GeneratedImageDto[];

  @ApiProperty({
    description: 'Final prompt used for generation',
  })
  prompt: string;
}
