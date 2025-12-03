import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';
import {
  GenerateImageDto,
  ImageStyle,
  GenerateImageResponseDto,
  GeneratedImageDto,
} from '../../presentation/dtos/generate-image.dto';

@Injectable()
export class AiImageService {
  private readonly logger = new Logger(AiImageService.name);
  private openai: OpenAI | null = null;

  constructor(private configService: ConfigService) {
    const apiKey = this.configService.get<string>('OPENAI_API_KEY');
    if (apiKey) {
      this.openai = new OpenAI({
        apiKey,
      });
      this.logger.log('OpenAI client initialized');
    } else {
      this.logger.warn('OPENAI_API_KEY not found. AI image generation will be disabled.');
    }
  }

  /**
   * Generate product images using OpenAI DALL-E
   */
  async generateImages(dto: GenerateImageDto): Promise<GenerateImageResponseDto> {
    if (!this.openai) {
      throw new BadRequestException(
        'AI image generation is not configured. Please set OPENAI_API_KEY.',
      );
    }

    try {
      const { prompt, style, count = 4 } = dto;

      // Enhance prompt based on style
      const enhancedPrompt = this.enhancePrompt(prompt, style);

      this.logger.log(`Generating ${count} images with style: ${style}`);

      // Generate images using DALL-E 3
      // Note: DALL-E 3 only supports n=1, so we need to make multiple calls
      const imagePromises: Promise<GeneratedImageDto>[] = [];

      for (let i = 0; i < count; i++) {
        imagePromises.push(this.generateSingleImage(enhancedPrompt, style, i));
      }

      const images = await Promise.all(imagePromises);

      return {
        images,
        prompt: enhancedPrompt,
      };
    } catch (error) {
      this.logger.error('Failed to generate images', error);
      throw new BadRequestException(
        error instanceof Error ? error.message : 'Failed to generate images',
      );
    }
  }

  /**
   * Generate a single image
   */
  private async generateSingleImage(
    prompt: string,
    style: ImageStyle,
    index: number,
  ): Promise<GeneratedImageDto> {
    if (!this.openai) {
      throw new BadRequestException('OpenAI client not initialized');
    }

    try {
      // Add variation to prompt for diversity
      const variedPrompt =
        index > 0 ? `${prompt}, variation ${index + 1}, different angle or composition` : prompt;

      const response = await this.openai.images.generate({
        model: 'dall-e-3',
        prompt: variedPrompt,
        n: 1,
        size: '1024x1024',
        quality: 'standard',
        response_format: 'url',
      });

      const imageUrl = response.data[0]?.url;
      if (!imageUrl) {
        throw new Error('No image URL returned from OpenAI');
      }

      return {
        url: imageUrl,
        prompt: variedPrompt,
        style,
      };
    } catch (error) {
      this.logger.error(`Failed to generate image ${index + 1}`, error);
      throw error;
    }
  }

  /**
   * Enhance prompt based on style
   */
  private enhancePrompt(prompt: string, style: ImageStyle): string {
    const styleEnhancements: Record<ImageStyle, string> = {
      [ImageStyle.PRODUCT]:
        'on white background, studio lighting, clean and minimal, high quality, commercial product photo, 4k resolution, sharp focus',
      [ImageStyle.LIFESTYLE]:
        'in natural setting, lifestyle photography, contextual environment, warm lighting, realistic scene, 4k resolution',
      [ImageStyle.MINIMAL]:
        'minimalist design, simple composition, clean background, modern aesthetic, 4k resolution, sharp focus',
      [ImageStyle.PROFESSIONAL]:
        'professional medical/industrial product photo, clear details, accurate representation, technical photography, 4k resolution, sharp focus',
    };

    const enhancement = styleEnhancements[style] || styleEnhancements[ImageStyle.PRODUCT];

    // Avoid duplicate enhancements if already in prompt
    if (prompt.toLowerCase().includes(enhancement.toLowerCase().split(',')[0])) {
      return prompt;
    }

    return `${prompt}, ${enhancement}`;
  }

  /**
   * Check if AI service is available
   */
  isAvailable(): boolean {
    return this.openai !== null;
  }
}
