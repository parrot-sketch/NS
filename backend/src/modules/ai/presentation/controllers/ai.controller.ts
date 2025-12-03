import { Body, Controller, Post, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AiImageService } from '../../application/services/ai-image.service';
import { GenerateImageDto, GenerateImageResponseDto } from '../dtos/generate-image.dto';
import { JwtAuthGuard } from '../../../auth/presentation/guards/jwt-auth.guard';

@ApiTags('ai')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('ai')
export class AiController {
  constructor(private readonly aiImageService: AiImageService) {}

  @Post('generate-images')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Generate product images using AI' })
  @ApiResponse({
    status: 200,
    description: 'Images generated successfully',
    type: GenerateImageResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request or AI service not configured',
  })
  async generateImages(@Body() dto: GenerateImageDto): Promise<GenerateImageResponseDto> {
    return this.aiImageService.generateImages(dto);
  }
}
