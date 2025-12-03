import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Body,
  Param,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { LocationConfigurationService } from '../../application/services/location-configuration.service';
import { CreateLocationConfigurationDto } from '../dtos/location-configuration/create-location-configuration.dto';
import { LocationConfigurationResponseDto } from '../dtos/location-configuration/location-configuration-response.dto';
import { JwtAuthGuard } from '../../../auth/presentation/guards/jwt-auth.guard';

@ApiTags('Location Configuration')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('location-configurations')
export class LocationConfigurationController {
  constructor(private readonly configService: LocationConfigurationService) {}

  @Post()
  @ApiOperation({ summary: 'Create location configuration' })
  @ApiResponse({ status: 201, type: LocationConfigurationResponseDto })
  async create(
    @Body() dto: CreateLocationConfigurationDto,
  ): Promise<LocationConfigurationResponseDto> {
    return this.configService.create(dto);
  }

  @Get('location/:locationId')
  @ApiOperation({ summary: 'Get configuration by location ID' })
  @ApiResponse({ status: 200, type: LocationConfigurationResponseDto })
  async getByLocationId(
    @Param('locationId') locationId: string,
  ): Promise<LocationConfigurationResponseDto | null> {
    return this.configService.getByLocationId(locationId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get configuration by ID' })
  @ApiResponse({ status: 200, type: LocationConfigurationResponseDto })
  async findOne(@Param('id') id: string): Promise<LocationConfigurationResponseDto> {
    return this.configService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update configuration by ID' })
  @ApiResponse({ status: 200, type: LocationConfigurationResponseDto })
  async updateById(
    @Param('id') id: string,
    @Body() dto: Partial<CreateLocationConfigurationDto>,
  ): Promise<LocationConfigurationResponseDto> {
    return this.configService.updateById(id, dto);
  }

  @Put('location/:locationId')
  @ApiOperation({ summary: 'Update configuration by location ID' })
  @ApiResponse({ status: 200, type: LocationConfigurationResponseDto })
  async update(
    @Param('locationId') locationId: string,
    @Body() dto: Partial<CreateLocationConfigurationDto>,
  ): Promise<LocationConfigurationResponseDto> {
    return this.configService.update(locationId, dto);
  }

  @Delete('location/:locationId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete configuration' })
  @ApiResponse({ status: 204 })
  async remove(@Param('locationId') locationId: string): Promise<void> {
    return this.configService.remove(locationId);
  }
}
