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
import { OrderService } from '../../application/services/order.service';
import { CreateOrderDto } from '../dtos/order/create-order.dto';
import { UpdateOrderDto } from '../dtos/order/update-order.dto';
import { OrderQueryDto } from '../dtos/order/order-query.dto';
import { OrderResponseDto, OrderListResponseDto } from '../dtos/order/order-response.dto';
import { JwtAuthGuard } from '../../../auth/presentation/guards/jwt-auth.guard';
import { CurrentUser } from '../../../../common/decorators/current-user.decorator';
import { OrderStatus } from '@prisma/client';

@ApiTags('orders')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('orders')
export class OrderController {
  constructor(private readonly orderService: OrderService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new purchase order' })
  @ApiResponse({ status: 201, type: OrderResponseDto })
  async create(
    @Body() dto: CreateOrderDto,
    @CurrentUser() currentUser: any,
  ): Promise<OrderResponseDto> {
    const userId = currentUser?.sub || currentUser?.id;
    return this.orderService.create(dto, userId);
  }

  @Get()
  @ApiOperation({ summary: 'List purchase orders with pagination and filtering' })
  @ApiResponse({ status: 200, type: OrderListResponseDto })
  async findAll(@Query() query: OrderQueryDto): Promise<OrderListResponseDto> {
    return this.orderService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get purchase order details' })
  @ApiResponse({ status: 200, type: OrderResponseDto })
  async findOne(@Param('id') id: string): Promise<OrderResponseDto> {
    return this.orderService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update purchase order' })
  @ApiResponse({ status: 200, type: OrderResponseDto })
  async update(@Param('id') id: string, @Body() dto: UpdateOrderDto): Promise<OrderResponseDto> {
    return this.orderService.update(id, dto);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Update purchase order status' })
  @ApiResponse({ status: 200, type: OrderResponseDto })
  async updateStatus(
    @Param('id') id: string,
    @Body('status') status: OrderStatus,
  ): Promise<OrderResponseDto> {
    return this.orderService.updateStatus(id, status);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a purchase order' })
  async remove(@Param('id') id: string): Promise<void> {
    return this.orderService.remove(id);
  }
}
