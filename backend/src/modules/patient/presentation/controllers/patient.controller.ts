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
import { PatientService } from '../../application/services/patient.service';
import { CreatePatientDto } from '../dtos/patient/create-patient.dto';
import { UpdatePatientDto } from '../dtos/patient/update-patient.dto';
import { PatientQueryDto } from '../dtos/patient/patient-query.dto';
import {
  PatientListResponseDto,
  PatientResponseDto,
} from '../dtos/patient/patient-response.dto';
import { JwtAuthGuard } from '../../../auth/presentation/guards/jwt-auth.guard';

@ApiTags('patients')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('patients')
export class PatientController {
  constructor(private readonly patientService: PatientService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new patient' })
  @ApiResponse({ status: 201, type: PatientResponseDto, description: 'Patient created successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  async create(@Body() dto: CreatePatientDto): Promise<PatientResponseDto> {
    return this.patientService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'List patients with pagination and filtering' })
  @ApiResponse({ status: 200, type: PatientListResponseDto })
  async findAll(@Query() query: PatientQueryDto): Promise<PatientListResponseDto> {
    return this.patientService.findAll(query);
  }

  @Get('by-number/:patientNumber')
  @ApiOperation({ summary: 'Get patient by patient number' })
  @ApiResponse({ status: 200, type: PatientResponseDto })
  @ApiResponse({ status: 404, description: 'Patient not found' })
  async findByPatientNumber(
    @Param('patientNumber') patientNumber: string,
  ): Promise<PatientResponseDto> {
    return this.patientService.findByPatientNumber(patientNumber);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get patient by ID' })
  @ApiResponse({ status: 200, type: PatientResponseDto })
  @ApiResponse({ status: 404, description: 'Patient not found' })
  async findOne(@Param('id') id: string): Promise<PatientResponseDto> {
    return this.patientService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update patient information' })
  @ApiResponse({ status: 200, type: PatientResponseDto })
  @ApiResponse({ status: 404, description: 'Patient not found' })
  async update(
    @Param('id') id: string,
    @Body() dto: UpdatePatientDto,
  ): Promise<PatientResponseDto> {
    return this.patientService.update(id, dto);
  }

  @Patch(':id/reactivate')
  @ApiOperation({ summary: 'Reactivate a deactivated patient' })
  @ApiResponse({ status: 200, type: PatientResponseDto })
  @ApiResponse({ status: 404, description: 'Patient not found' })
  async reactivate(@Param('id') id: string): Promise<PatientResponseDto> {
    return this.patientService.reactivate(id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Deactivate a patient (soft delete)' })
  @ApiResponse({ status: 204, description: 'Patient deactivated successfully' })
  @ApiResponse({ status: 404, description: 'Patient not found' })
  async remove(@Param('id') id: string): Promise<void> {
    return this.patientService.remove(id);
  }
}

