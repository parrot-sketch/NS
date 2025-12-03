import { Body, Controller, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { SterilizationService } from '../../application/services/sterilization.service';
import { CreateSterilizationEventDto } from '../dtos/sterilization/create-sterilization-event.dto';
import { SterilizationQueryDto } from '../dtos/sterilization/sterilization-query.dto';
import {
  SterilizationEventListResponseDto,
  SterilizationEventResponseDto,
} from '../dtos/sterilization/sterilization-response.dto';
import { JwtAuthGuard } from '../../../auth/presentation/guards/jwt-auth.guard';
import { CurrentUser } from '../../../../common/decorators/current-user.decorator';

@ApiTags('sterilization')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('sterilization/events')
export class SterilizationController {
  constructor(private readonly sterilizationService: SterilizationService) {}

  @Post()
  @ApiOperation({ summary: 'Log a sterilization event' })
  @ApiResponse({ status: 201, type: SterilizationEventResponseDto })
  async logEvent(
    @Body() dto: CreateSterilizationEventDto,
    @CurrentUser() currentUser: any,
  ): Promise<SterilizationEventResponseDto> {
    const userId = currentUser?.sub || currentUser?.id;
    return this.sterilizationService.logEvent(dto, userId);
  }

  @Get()
  @ApiOperation({ summary: 'List sterilization events' })
  @ApiResponse({ status: 200, type: SterilizationEventListResponseDto })
  async findAll(@Query() query: SterilizationQueryDto): Promise<SterilizationEventListResponseDto> {
    return this.sterilizationService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get details of a sterilization event' })
  @ApiResponse({ status: 200, type: SterilizationEventResponseDto })
  async findOne(@Param('id') id: string): Promise<SterilizationEventResponseDto> {
    return this.sterilizationService.findOne(id);
  }
}
