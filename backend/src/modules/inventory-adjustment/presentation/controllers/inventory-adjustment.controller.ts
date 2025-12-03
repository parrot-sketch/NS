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
import { InventoryAdjustmentService } from '../../application/services/inventory-adjustment.service';
import { CreateInventoryAdjustmentDto } from '../dtos/inventory-adjustment/create-inventory-adjustment.dto';
import { UpdateInventoryAdjustmentDto } from '../dtos/inventory-adjustment/update-inventory-adjustment.dto';
import { InventoryAdjustmentQueryDto } from '../dtos/inventory-adjustment/inventory-adjustment-query.dto';
import {
  InventoryAdjustmentListResponseDto,
  InventoryAdjustmentResponseDto,
} from '../dtos/inventory-adjustment/inventory-adjustment-response.dto';
import { JwtAuthGuard } from '../../../auth/presentation/guards/jwt-auth.guard';
import { CurrentUser } from '../../../../common/decorators/current-user.decorator';

@ApiTags('inventory-adjustments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('inventory-adjustments')
export class InventoryAdjustmentController {
  constructor(private readonly adjustmentService: InventoryAdjustmentService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new inventory adjustment' })
  @ApiResponse({ status: 201, type: InventoryAdjustmentResponseDto })
  async create(
    @Body() dto: CreateInventoryAdjustmentDto,
    @CurrentUser() currentUser: any,
  ): Promise<InventoryAdjustmentResponseDto> {
    const userId = currentUser?.sub || currentUser?.id;
    return this.adjustmentService.create(dto, userId);
  }

  @Get()
  @ApiOperation({ summary: 'List inventory adjustments with pagination and filtering' })
  @ApiResponse({ status: 200, type: InventoryAdjustmentListResponseDto })
  async findAll(
    @Query() query: InventoryAdjustmentQueryDto,
  ): Promise<InventoryAdjustmentListResponseDto> {
    return this.adjustmentService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get inventory adjustment details' })
  @ApiResponse({ status: 200, type: InventoryAdjustmentResponseDto })
  async findOne(@Param('id') id: string): Promise<InventoryAdjustmentResponseDto> {
    return this.adjustmentService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update inventory adjustment (notes/reason only)' })
  @ApiResponse({ status: 200, type: InventoryAdjustmentResponseDto })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateInventoryAdjustmentDto,
    @CurrentUser() currentUser: any,
  ): Promise<InventoryAdjustmentResponseDto> {
    const userId = currentUser?.sub || currentUser?.id;
    return this.adjustmentService.update(id, dto, userId);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an inventory adjustment (reverses stock changes)' })
  async remove(@Param('id') id: string, @CurrentUser() currentUser: any): Promise<void> {
    const userId = currentUser?.sub || currentUser?.id;
    return this.adjustmentService.remove(id, userId);
  }
}
