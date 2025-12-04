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
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { PatientService } from '../../application/services/patient.service';
import { CreatePatientDto } from '../dtos/patient/create-patient.dto';
import { UpdatePatientDto } from '../dtos/patient/update-patient.dto';
import { PatientQueryDto } from '../dtos/patient/patient-query.dto';
import {
  PatientListResponseDto,
  PatientResponseDto,
} from '../dtos/patient/patient-response.dto';
import { JwtAuthGuard } from '../../../auth/presentation/guards/jwt-auth.guard';
import { CurrentUser } from '../../../../common/decorators/current-user.decorator';

@ApiTags('patients')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('patients')
export class PatientController {
  constructor(private readonly patientService: PatientService) {}

  /**
   * Extract audit context from request for compliance logging
   */
  private getAuditContext(req: Request & { user?: any }): {
    userId?: string;
    ipAddress?: string;
    userAgent?: string;
  } {
    return {
      userId: req.user?.sub || req.user?.id || undefined,
      ipAddress:
        (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
        (req.headers['x-real-ip'] as string) ||
        req.ip ||
        req.socket.remoteAddress ||
        undefined,
      userAgent: req.headers['user-agent'] || undefined,
    };
  }

  @Post()
  @ApiOperation({ summary: 'Create a new patient' })
  @ApiResponse({ status: 201, type: PatientResponseDto, description: 'Patient created successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  async create(
    @Body() dto: CreatePatientDto,
    @Req() req: Request & { user?: any },
  ): Promise<PatientResponseDto> {
    return this.patientService.create(dto, this.getAuditContext(req));
  }

  @Get()
  @ApiOperation({ summary: 'List patients with pagination and filtering' })
  @ApiResponse({ status: 200, type: PatientListResponseDto })
  async findAll(
    @Query() query: PatientQueryDto,
    @Req() req: Request & { user?: any },
  ): Promise<PatientListResponseDto> {
    return this.patientService.findAll(query, this.getAuditContext(req));
  }

  @Get('by-number/:patientNumber')
  @ApiOperation({ summary: 'Get patient by patient number' })
  @ApiResponse({ status: 200, type: PatientResponseDto })
  @ApiResponse({ status: 404, description: 'Patient not found' })
  async findByPatientNumber(
    @Param('patientNumber') patientNumber: string,
    @Req() req: Request & { user?: any },
  ): Promise<PatientResponseDto> {
    return this.patientService.findByPatientNumber(patientNumber, this.getAuditContext(req));
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get patient by ID' })
  @ApiResponse({ status: 200, type: PatientResponseDto })
  @ApiResponse({ status: 404, description: 'Patient not found' })
  async findOne(
    @Param('id') id: string,
    @Req() req: Request & { user?: any },
  ): Promise<PatientResponseDto> {
    return this.patientService.findOne(id, this.getAuditContext(req));
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update patient information' })
  @ApiResponse({ status: 200, type: PatientResponseDto })
  @ApiResponse({ status: 404, description: 'Patient not found' })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdatePatientDto,
    @Req() req: Request & { user?: any },
  ): Promise<PatientResponseDto> {
    return this.patientService.update(id, dto, this.getAuditContext(req));
  }

  @Patch(':id/reactivate')
  @ApiOperation({ summary: 'Reactivate a deactivated patient' })
  @ApiResponse({ status: 200, type: PatientResponseDto })
  @ApiResponse({ status: 404, description: 'Patient not found' })
  async reactivate(
    @Param('id') id: string,
    @Req() req: Request & { user?: any },
  ): Promise<PatientResponseDto> {
    return this.patientService.reactivate(id, this.getAuditContext(req));
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Deactivate a patient (soft delete)' })
  @ApiResponse({ status: 204, description: 'Patient deactivated successfully' })
  @ApiResponse({ status: 404, description: 'Patient not found' })
  async remove(
    @Param('id') id: string,
    @Req() req: Request & { user?: any },
  ): Promise<void> {
    return this.patientService.remove(id, this.getAuditContext(req));
  }
}

