import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AuditService } from '../../application/services/audit.service';
import { AuditLogQueryDto } from '../dtos/audit-log-query.dto';
import { AuditLogResponseDto, AuditLogListResponseDto } from '../dtos/audit-log-response.dto';
import { JwtAuthGuard } from '../../../auth/presentation/guards/jwt-auth.guard';

@ApiTags('audit-logs')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('audit-logs')
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  @ApiOperation({ summary: 'List audit logs with pagination and filtering' })
  @ApiResponse({ status: 200, type: AuditLogListResponseDto })
  async findAll(@Query() query: AuditLogQueryDto): Promise<AuditLogListResponseDto> {
    return this.auditService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a single audit log entry' })
  @ApiResponse({ status: 200, type: AuditLogResponseDto })
  async findOne(@Param('id') id: string): Promise<AuditLogResponseDto> {
    return this.auditService.findOne(id);
  }
}

