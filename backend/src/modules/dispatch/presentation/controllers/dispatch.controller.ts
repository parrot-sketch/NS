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
import { DispatchService } from '../../application/services/dispatch.service';
import { CreateDispatchDto } from '../dtos/dispatch/create-dispatch.dto';
import { UpdateDispatchDto } from '../dtos/dispatch/update-dispatch.dto';
import { DispatchQueryDto } from '../dtos/dispatch/dispatch-query.dto';
import {
  DispatchListResponseDto,
  DispatchResponseDto,
} from '../dtos/dispatch/dispatch-response.dto';
import { JwtAuthGuard } from '../../../auth/presentation/guards/jwt-auth.guard';
import { CurrentUser } from '../../../../common/decorators/current-user.decorator';
import { DispatchStatus } from '@prisma/client';

@ApiTags('dispatches')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('dispatches')
export class DispatchController {
  constructor(private readonly dispatchService: DispatchService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new dispatch' })
  @ApiResponse({ status: 201, type: DispatchResponseDto })
  async create(
    @Body() dto: CreateDispatchDto,
    @CurrentUser() currentUser: any,
  ): Promise<DispatchResponseDto> {
    const userId = currentUser?.sub || currentUser?.id;
    return this.dispatchService.create(dto, userId);
  }

  @Post('from-sales-order/:salesOrderId')
  @ApiOperation({ summary: 'Create a dispatch from a sales order' })
  @ApiResponse({ status: 201, type: DispatchResponseDto })
  async createFromSalesOrder(
    @Param('salesOrderId') salesOrderId: string,
    @Body() dto: Partial<CreateDispatchDto>,
    @CurrentUser() currentUser: any,
  ): Promise<DispatchResponseDto> {
    const userId = currentUser?.sub || currentUser?.id;
    return this.dispatchService.createFromSalesOrder(
      salesOrderId,
      dto.sourceLocationId,
      dto,
      userId,
    );
  }

  @Get()
  @ApiOperation({ summary: 'List dispatches with pagination and filtering' })
  @ApiResponse({ status: 200, type: DispatchListResponseDto })
  async findAll(@Query() query: DispatchQueryDto): Promise<DispatchListResponseDto> {
    return this.dispatchService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get dispatch details' })
  @ApiResponse({ status: 200, type: DispatchResponseDto })
  async findOne(@Param('id') id: string): Promise<DispatchResponseDto> {
    return this.dispatchService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update dispatch details' })
  @ApiResponse({ status: 200, type: DispatchResponseDto })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateDispatchDto,
    @CurrentUser() currentUser: any,
  ): Promise<DispatchResponseDto> {
    const userId = currentUser?.sub || currentUser?.id;
    return this.dispatchService.update(id, dto, userId);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Update dispatch status' })
  @ApiResponse({ status: 200, type: DispatchResponseDto })
  async updateStatus(
    @Param('id') id: string,
    @Body('status') status: DispatchStatus,
    @CurrentUser() currentUser: any,
  ): Promise<DispatchResponseDto> {
    const userId = currentUser?.sub || currentUser?.id;
    return this.dispatchService.updateStatus(id, status, userId);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a dispatch' })
  async remove(@Param('id') id: string): Promise<void> {
    return this.dispatchService.remove(id);
  }
}
