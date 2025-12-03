import {
  Controller,
  Post,
  Get,
  Param,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { EtimsService } from '../../application/services/etims.service';
import { SubmitInvoiceDto } from '../dtos/submit-invoice.dto';
import { EtimsStatusResponseDto } from '../dtos/etims-status-response.dto';
import { EtimsAuditLogResponseDto } from '../dtos/etims-audit-log-response.dto';
import { JwtAuthGuard } from '../../../auth/presentation/guards/jwt-auth.guard';

@ApiTags('etims')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('etims')
export class EtimsController {
  constructor(private readonly etimsService: EtimsService) {}

  @Post('invoices/:invoiceId/submit')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Submit an invoice to ETIMS' })
  @ApiResponse({ status: 200, description: 'Invoice submitted successfully' })
  @ApiResponse({ status: 404, description: 'Invoice not found' })
  @ApiResponse({ status: 400, description: 'Invalid invoice or submission failed' })
  async submitInvoice(
    @Param('invoiceId') invoiceId: string,
    @Body() dto: { force?: boolean },
  ) {
    return this.etimsService.submitInvoice(invoiceId, dto.force || false);
  }

  @Post('invoices/:invoiceId/retry')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Retry failed invoice submission to ETIMS' })
  @ApiResponse({ status: 200, description: 'Invoice submission retried successfully' })
  @ApiResponse({ status: 404, description: 'Invoice not found' })
  async retrySubmission(@Param('invoiceId') invoiceId: string) {
    return this.etimsService.retrySubmission(invoiceId);
  }

  @Get('invoices/:invoiceId/status')
  @ApiOperation({ summary: 'Get ETIMS status for an invoice' })
  @ApiResponse({ status: 200, type: EtimsStatusResponseDto })
  @ApiResponse({ status: 404, description: 'Invoice not found' })
  async getInvoiceStatus(@Param('invoiceId') invoiceId: string): Promise<EtimsStatusResponseDto> {
    const status = await this.etimsService.getInvoiceStatus(invoiceId);
    return {
      invoiceId: status.invoiceId,
      invoiceNumber: status.invoiceNumber,
      etimsStatus: status.etimsStatus || 'PENDING',
      etimsInvoiceId: status.etimsInvoiceId,
      etimsQrCode: status.etimsQrCode,
      etimsSubmittedAt: status.etimsSubmittedAt,
      etimsValidatedAt: status.etimsValidatedAt,
      etimsErrorMessage: status.etimsErrorMessage,
      etimsRetryCount: status.etimsRetryCount,
    };
  }

  @Get('invoices/:invoiceId/audit-logs')
  @ApiOperation({ summary: 'Get ETIMS audit logs for an invoice' })
  @ApiResponse({ status: 200, type: [EtimsAuditLogResponseDto] })
  @ApiResponse({ status: 404, description: 'Invoice not found' })
  async getAuditLogs(@Param('invoiceId') invoiceId: string): Promise<EtimsAuditLogResponseDto[]> {
    return this.etimsService.getAuditLogs(invoiceId);
  }
}

