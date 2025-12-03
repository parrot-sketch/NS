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
import { SalesOrderService } from '../../application/services/sales-order.service';
import { CreateSalesOrderDto } from '../dtos/sales-order/create-sales-order.dto';
import { UpdateSalesOrderDto } from '../dtos/sales-order/update-sales-order.dto';
import { SalesOrderQueryDto } from '../dtos/sales-order/sales-order-query.dto';
import {
  SalesOrderListResponseDto,
  SalesOrderResponseDto,
} from '../dtos/sales-order/sales-order-response.dto';
import { JwtAuthGuard } from '../../../auth/presentation/guards/jwt-auth.guard';
import { CurrentUser } from '../../../../common/decorators/current-user.decorator';
import { SalesOrderStatus } from '@prisma/client';

@ApiTags('sales-orders')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('sales-orders')
export class SalesOrderController {
  constructor(private readonly salesOrderService: SalesOrderService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new sales order' })
  @ApiResponse({ status: 201, type: SalesOrderResponseDto })
  async create(
    @Body() dto: CreateSalesOrderDto,
    @CurrentUser() currentUser: any,
  ): Promise<SalesOrderResponseDto> {
    const userId = currentUser?.sub || currentUser?.id;
    return this.salesOrderService.create(dto, userId);
  }

  @Get()
  @ApiOperation({ summary: 'List sales orders with pagination and filtering' })
  @ApiResponse({ status: 200, type: SalesOrderListResponseDto })
  async findAll(@Query() query: SalesOrderQueryDto): Promise<SalesOrderListResponseDto> {
    return this.salesOrderService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get sales order details' })
  @ApiResponse({ status: 200, type: SalesOrderResponseDto })
  async findOne(@Param('id') id: string): Promise<SalesOrderResponseDto> {
    return this.salesOrderService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update sales order details' })
  @ApiResponse({ status: 200, type: SalesOrderResponseDto })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateSalesOrderDto,
  ): Promise<SalesOrderResponseDto> {
    return this.salesOrderService.update(id, dto);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Update sales order status' })
  @ApiResponse({ status: 200, type: SalesOrderResponseDto })
  async updateStatus(
    @Param('id') id: string,
    @Body('status') status: SalesOrderStatus,
  ): Promise<SalesOrderResponseDto> {
    return this.salesOrderService.updateStatus(id, status);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a sales order' })
  async remove(@Param('id') id: string): Promise<void> {
    return this.salesOrderService.remove(id);
  }
}
