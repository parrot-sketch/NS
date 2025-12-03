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
import { InvoiceService } from '../../application/services/invoice.service';
import { CreateInvoiceDto } from '../dtos/invoice/create-invoice.dto';
import { UpdateInvoiceDto } from '../dtos/invoice/update-invoice.dto';
import { InvoiceQueryDto } from '../dtos/invoice/invoice-query.dto';
import { InvoiceListResponseDto, InvoiceResponseDto } from '../dtos/invoice/invoice-response.dto';
import { CreateInvoicePaymentDto } from '../dtos/invoice-payment/create-invoice-payment.dto';
import { InvoicePaymentResponseDto } from '../dtos/invoice-payment/invoice-payment-response.dto';
import { JwtAuthGuard } from '../../../auth/presentation/guards/jwt-auth.guard';
import { CurrentUser } from '../../../../common/decorators/current-user.decorator';
import { InvoiceStatus } from '@prisma/client';

@ApiTags('invoices')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('invoices')
export class InvoiceController {
  constructor(private readonly invoiceService: InvoiceService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new invoice' })
  @ApiResponse({ status: 201, type: InvoiceResponseDto })
  async create(
    @Body() dto: CreateInvoiceDto,
    @CurrentUser() currentUser: any,
  ): Promise<InvoiceResponseDto> {
    const userId = currentUser?.sub || currentUser?.id;
    return this.invoiceService.create(dto, userId);
  }

  @Post('from-sales-order/:salesOrderId')
  @ApiOperation({ summary: 'Create an invoice from a sales order' })
  @ApiResponse({ status: 201, type: InvoiceResponseDto })
  async createFromSalesOrder(
    @Param('salesOrderId') salesOrderId: string,
    @Body() dto: Partial<CreateInvoiceDto>,
    @CurrentUser() currentUser: any,
  ): Promise<InvoiceResponseDto> {
    const userId = currentUser?.sub || currentUser?.id;
    return this.invoiceService.createFromSalesOrder(salesOrderId, dto, userId);
  }

  @Get()
  @ApiOperation({ summary: 'List invoices with pagination and filtering' })
  @ApiResponse({ status: 200, type: InvoiceListResponseDto })
  async findAll(@Query() query: InvoiceQueryDto): Promise<InvoiceListResponseDto> {
    return this.invoiceService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get invoice details' })
  @ApiResponse({ status: 200, type: InvoiceResponseDto })
  async findOne(@Param('id') id: string): Promise<InvoiceResponseDto> {
    return this.invoiceService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update invoice details' })
  @ApiResponse({ status: 200, type: InvoiceResponseDto })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateInvoiceDto,
    @CurrentUser() currentUser: any,
  ): Promise<InvoiceResponseDto> {
    const userId = currentUser?.sub || currentUser?.id;
    return this.invoiceService.update(id, dto, userId);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Update invoice status' })
  @ApiResponse({ status: 200, type: InvoiceResponseDto })
  async updateStatus(
    @Param('id') id: string,
    @Body('status') status: InvoiceStatus,
  ): Promise<InvoiceResponseDto> {
    return this.invoiceService.updateStatus(id, status);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an invoice' })
  async remove(@Param('id') id: string): Promise<void> {
    return this.invoiceService.remove(id);
  }

  @Post(':id/payments')
  @ApiOperation({ summary: 'Record a payment for an invoice' })
  @ApiResponse({ status: 201, type: InvoicePaymentResponseDto })
  async createPayment(
    @Param('id') invoiceId: string,
    @Body() dto: Omit<CreateInvoicePaymentDto, 'invoiceId'>,
    @CurrentUser() currentUser: any,
  ): Promise<InvoicePaymentResponseDto> {
    const userId = currentUser?.sub || currentUser?.id;
    return this.invoiceService.createPayment(invoiceId, dto, userId);
  }

  @Get(':id/payments')
  @ApiOperation({ summary: 'Get all payments for an invoice' })
  @ApiResponse({ status: 200, type: [InvoicePaymentResponseDto] })
  async getPayments(@Param('id') invoiceId: string): Promise<InvoicePaymentResponseDto[]> {
    return this.invoiceService.getInvoicePayments(invoiceId);
  }
}
