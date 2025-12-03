import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { TemperatureMonitoringService } from '../../application/services/temperature-monitoring.service';
import { CreateTemperatureReadingDto } from '../dtos/temperature/create-temperature-reading.dto';
import { TemperatureQueryDto } from '../dtos/temperature/temperature-query.dto';
import {
  TemperatureReadingListResponseDto,
  TemperatureReadingResponseDto,
} from '../dtos/temperature/temperature-response.dto';
import { JwtAuthGuard } from '../../../auth/presentation/guards/jwt-auth.guard';

@ApiTags('temperature-readings')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('temperature-readings')
export class TemperatureMonitoringController {
  constructor(private readonly temperatureService: TemperatureMonitoringService) {}

  @Post()
  @ApiOperation({ summary: 'Record a temperature reading' })
  @ApiResponse({ status: 201, type: TemperatureReadingResponseDto })
  async record(@Body() dto: CreateTemperatureReadingDto): Promise<TemperatureReadingResponseDto> {
    return this.temperatureService.recordReading(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List temperature readings' })
  @ApiResponse({ status: 200, type: TemperatureReadingListResponseDto })
  async findAll(@Query() query: TemperatureQueryDto): Promise<TemperatureReadingListResponseDto> {
    return this.temperatureService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single temperature reading' })
  @ApiResponse({ status: 200, type: TemperatureReadingResponseDto })
  async findOne(@Param('id') id: string): Promise<TemperatureReadingResponseDto> {
    return this.temperatureService.findOne(id);
  }
}
