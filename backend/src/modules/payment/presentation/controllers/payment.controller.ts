import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../auth/presentation/guards/jwt-auth.guard';
import { CurrentUser } from '../../../../common/decorators/current-user.decorator';
import { PaymentService } from '../../application/services/payment.service';
import { CreatePaymentDto } from '../dtos/payment/create-payment.dto';
import { UpdatePaymentDto } from '../dtos/payment/update-payment.dto';
import { PaymentQueryDto } from '../dtos/payment/payment-query.dto';
import { PaymentResponseDto, PaymentListResponseDto } from '../dtos/payment/payment-response.dto';

@ApiTags('Payments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('payments')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new payment' })
  @ApiResponse({
    status: 201,
    description: 'Payment created successfully',
    type: PaymentResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 404, description: 'Bill not found' })
  async create(
    @Body() dto: CreatePaymentDto,
    @CurrentUser() currentUser: any,
  ): Promise<PaymentResponseDto> {
    const userId = currentUser?.sub || currentUser?.id;
    return this.paymentService.create(dto, userId);
  }

  @Get()
  @ApiOperation({ summary: 'Get all payments' })
  @ApiResponse({
    status: 200,
    description: 'List of payments',
    type: PaymentListResponseDto,
  })
  async findAll(@Query() query: PaymentQueryDto): Promise<PaymentListResponseDto> {
    return this.paymentService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a payment by ID' })
  @ApiResponse({
    status: 200,
    description: 'Payment details',
    type: PaymentResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Payment not found' })
  async findOne(@Param('id') id: string): Promise<PaymentResponseDto> {
    return this.paymentService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a payment' })
  @ApiResponse({
    status: 200,
    description: 'Payment updated successfully',
    type: PaymentResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Payment not found' })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdatePaymentDto,
    @CurrentUser() currentUser?: any,
  ): Promise<PaymentResponseDto> {
    const userId = currentUser?.sub || currentUser?.id;
    return this.paymentService.update(id, dto, userId);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a payment' })
  @ApiResponse({ status: 204, description: 'Payment deleted successfully' })
  @ApiResponse({ status: 404, description: 'Payment not found' })
  async remove(@Param('id') id: string, @CurrentUser() currentUser: any): Promise<void> {
    const userId = currentUser?.sub || currentUser?.id;
    return this.paymentService.remove(id, userId);
  }
}
