import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { LocationTemplateService } from '../../application/services/location-template.service';
import { CreateLocationTemplateDto } from '../dtos/location-template/create-location-template.dto';
import { LocationTemplateResponseDto } from '../dtos/location-template/location-template-response.dto';
import { LocationType } from '@prisma/client';

@ApiTags('Location Templates')
@Controller('location-templates')
export class LocationTemplateController {
  constructor(private readonly templateService: LocationTemplateService) {}

  @Post()
  @ApiOperation({ summary: 'Create location template' })
  @ApiResponse({ status: 201, type: LocationTemplateResponseDto })
  async create(@Body() dto: CreateLocationTemplateDto): Promise<LocationTemplateResponseDto> {
    return this.templateService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all templates' })
  @ApiResponse({ status: 200, type: [LocationTemplateResponseDto] })
  async findAll(
    @Query('includeInactive') includeInactive?: string,
  ): Promise<LocationTemplateResponseDto[]> {
    return this.templateService.findAll(includeInactive === 'true');
  }

  @Get('type/:locationType')
  @ApiOperation({ summary: 'Get templates by location type' })
  @ApiResponse({ status: 200, type: [LocationTemplateResponseDto] })
  async findByLocationType(
    @Param('locationType') locationType: LocationType,
  ): Promise<LocationTemplateResponseDto[]> {
    return this.templateService.findByLocationType(locationType);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get template by ID' })
  @ApiResponse({ status: 200, type: LocationTemplateResponseDto })
  async findOne(@Param('id') id: string): Promise<LocationTemplateResponseDto> {
    return this.templateService.findOne(id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update template' })
  @ApiResponse({ status: 200, type: LocationTemplateResponseDto })
  async update(
    @Param('id') id: string,
    @Body() dto: Partial<CreateLocationTemplateDto>,
  ): Promise<LocationTemplateResponseDto> {
    return this.templateService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete template' })
  @ApiResponse({ status: 204 })
  async remove(@Param('id') id: string): Promise<void> {
    return this.templateService.remove(id);
  }
}
