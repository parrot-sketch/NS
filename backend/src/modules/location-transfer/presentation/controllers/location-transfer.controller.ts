import {
  Body,
  Controller,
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
import { LocationTransferService } from '../../application/services/location-transfer.service';
import { CreateLocationTransferDto } from '../dtos/location-transfer/create-location-transfer.dto';
import { ApproveTransferDto, RejectTransferDto } from '../dtos/location-transfer/approve-transfer.dto';
import { ShipTransferDto } from '../dtos/location-transfer/ship-transfer.dto';
import { ReceiveTransferDto } from '../dtos/location-transfer/receive-transfer.dto';
import { LocationTransferQueryDto } from '../dtos/location-transfer/location-transfer-query.dto';
import {
  LocationTransferResponseDto,
  LocationTransferListResponseDto,
} from '../dtos/location-transfer/location-transfer-response.dto';
import { JwtAuthGuard } from '../../../auth/presentation/guards/jwt-auth.guard';
import { CurrentUser } from '../../../../common/decorators/current-user.decorator';

@ApiTags('location-transfers')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('location-transfers')
export class LocationTransferController {
  constructor(private readonly transferService: LocationTransferService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new transfer request' })
  @ApiResponse({ status: 201, type: LocationTransferResponseDto })
  async create(
    @Body() dto: CreateLocationTransferDto,
    @CurrentUser() currentUser: any,
  ): Promise<LocationTransferResponseDto> {
    const userId = currentUser?.sub || currentUser?.id;
    const userRole = currentUser?.role;
    return this.transferService.create(dto, userId, userRole);
  }

  @Get()
  @ApiOperation({ summary: 'List transfers with pagination and filtering' })
  @ApiResponse({ status: 200, type: LocationTransferListResponseDto })
  async findAll(@Query() query: LocationTransferQueryDto): Promise<LocationTransferListResponseDto> {
    return this.transferService.list(query);
  }

  @Get('in-transit')
  @ApiOperation({ summary: 'Get in-transit inventory' })
  @ApiResponse({ status: 200, type: [LocationTransferResponseDto] })
  async getInTransit(@Query('locationId') locationId?: string): Promise<LocationTransferResponseDto[]> {
    return this.transferService.getInTransitInventory(locationId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get transfer details' })
  @ApiResponse({ status: 200, type: LocationTransferResponseDto })
  async findOne(@Param('id') id: string): Promise<LocationTransferResponseDto> {
    return this.transferService.getById(id);
  }

  @Patch(':id/approve')
  @ApiOperation({ summary: 'Approve a transfer request' })
  @ApiResponse({ status: 200, type: LocationTransferResponseDto })
  async approve(
    @Param('id') id: string,
    @Body() dto: ApproveTransferDto,
    @CurrentUser() currentUser: any,
  ): Promise<LocationTransferResponseDto> {
    const userId = currentUser?.sub || currentUser?.id;
    return this.transferService.approve(id, dto, userId);
  }

  @Patch(':id/reject')
  @ApiOperation({ summary: 'Reject a transfer request' })
  @ApiResponse({ status: 200, type: LocationTransferResponseDto })
  async reject(
    @Param('id') id: string,
    @Body() dto: RejectTransferDto,
    @CurrentUser() currentUser: any,
  ): Promise<LocationTransferResponseDto> {
    const userId = currentUser?.sub || currentUser?.id;
    return this.transferService.reject(id, dto, userId);
  }

  @Patch(':id/ship')
  @ApiOperation({ summary: 'Ship a transfer (move stock from source location)' })
  @ApiResponse({ status: 200, type: LocationTransferResponseDto })
  async ship(
    @Param('id') id: string,
    @Body() dto: ShipTransferDto,
    @CurrentUser() currentUser: any,
  ): Promise<LocationTransferResponseDto> {
    const userId = currentUser?.sub || currentUser?.id;
    return this.transferService.ship(id, dto, userId);
  }

  @Patch(':id/receive')
  @ApiOperation({ summary: 'Receive a transfer (add stock to destination location)' })
  @ApiResponse({ status: 200, type: LocationTransferResponseDto })
  async receive(
    @Param('id') id: string,
    @Body() dto: ReceiveTransferDto,
    @CurrentUser() currentUser: any,
  ): Promise<LocationTransferResponseDto> {
    const userId = currentUser?.sub || currentUser?.id;
    return this.transferService.receive(id, dto, userId);
  }

  @Patch(':id/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cancel a transfer' })
  @ApiResponse({ status: 200, type: LocationTransferResponseDto })
  async cancel(
    @Param('id') id: string,
    @CurrentUser() currentUser: any,
  ): Promise<LocationTransferResponseDto> {
    const userId = currentUser?.sub || currentUser?.id;
    return this.transferService.cancel(id, userId);
  }
}




