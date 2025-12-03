import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { LocationService } from '../../application/services/location.service';
import { CreateLocationDto } from '../dtos/location/create-location.dto';
import { UpdateLocationDto } from '../dtos/location/update-location.dto';
import { LocationQueryDto } from '../dtos/location/location-query.dto';
import {
  LocationListResponseDto,
  LocationResponseDto,
} from '../dtos/location/location-response.dto';
import { JwtAuthGuard } from '../../../auth/presentation/guards/jwt-auth.guard';

@ApiTags('locations')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('locations')
export class LocationController {
  constructor(private readonly locationService: LocationService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new location' })
  @ApiResponse({ status: 201, type: LocationResponseDto })
  async create(@Body() dto: CreateLocationDto): Promise<LocationResponseDto> {
    return this.locationService.create(dto);
  }

  @Post('from-template/:templateId')
  @ApiOperation({ summary: 'Create a location from template' })
  @ApiResponse({ status: 201, type: LocationResponseDto })
  async createFromTemplate(
    @Param('templateId') templateId: string,
    @Body() overrides: Partial<CreateLocationDto>,
  ): Promise<LocationResponseDto> {
    return this.locationService.createFromTemplate(templateId, overrides);
  }

  @Get()
  @ApiOperation({ summary: 'List locations with pagination and filtering' })
  @ApiResponse({ status: 200, type: LocationListResponseDto })
  async findAll(@Query() query: LocationQueryDto): Promise<LocationListResponseDto> {
    return this.locationService.findAll(query);
  }

  @Get('default')
  @ApiOperation({ summary: 'Get the default location' })
  @ApiResponse({ status: 200, type: LocationResponseDto })
  async findDefault(): Promise<LocationResponseDto | null> {
    return this.locationService.findDefault();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get location details' })
  @ApiResponse({ status: 200, type: LocationResponseDto })
  async findOne(@Param('id') id: string): Promise<LocationResponseDto> {
    return this.locationService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update location details' })
  @ApiResponse({ status: 200, type: LocationResponseDto })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateLocationDto,
  ): Promise<LocationResponseDto> {
    return this.locationService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a location' })
  async remove(@Param('id') id: string): Promise<void> {
    return this.locationService.remove(id);
  }
}
