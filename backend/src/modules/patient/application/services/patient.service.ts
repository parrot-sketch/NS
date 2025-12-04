import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { AuditService, AuditAction } from '../../../audit/application/services/audit.service';
import { CreatePatientDto } from '../../presentation/dtos/patient/create-patient.dto';
import { UpdatePatientDto } from '../../presentation/dtos/patient/update-patient.dto';
import { PatientQueryDto } from '../../presentation/dtos/patient/patient-query.dto';
import {
  PatientListResponseDto,
  PatientResponseDto,
} from '../../presentation/dtos/patient/patient-response.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class PatientService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  /**
   * Generate unique patient number
   * Format: PAT-YYYYMMDD-XXXX (e.g., PAT-20241203-0001)
   */
  private async generatePatientNumber(): Promise<string> {
    const today = new Date();
    const datePrefix = `PAT-${today.getFullYear()}${String(today.getMonth() + 1).padStart(2, '0')}${String(today.getDate()).padStart(2, '0')}`;
    
    // Find the highest sequence number for today
    const lastPatient = await this.prisma.patient.findFirst({
      where: {
        patientNumber: {
          startsWith: datePrefix,
        },
      },
      orderBy: {
        patientNumber: 'desc',
      },
    });

    let sequence = 1;
    if (lastPatient) {
      const lastSequence = parseInt(lastPatient.patientNumber.split('-').pop() || '0');
      sequence = lastSequence + 1;
    }

    const sequenceStr = String(sequence).padStart(4, '0');
    return `${datePrefix}-${sequenceStr}`;
  }

  /**
   * Calculate age from date of birth
   */
  private calculateAge(dateOfBirth: Date): number {
    const today = new Date();
    let age = today.getFullYear() - dateOfBirth.getFullYear();
    const monthDiff = today.getMonth() - dateOfBirth.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dateOfBirth.getDate())) {
      age--;
    }
    
    return age;
  }

  /**
   * Create a new patient
   * @param dto Patient creation data
   * @param auditContext Audit context (userId, ipAddress, userAgent)
   */
  async create(
    dto: CreatePatientDto,
    auditContext?: { userId?: string; ipAddress?: string; userAgent?: string },
  ): Promise<PatientResponseDto> {
    // Generate unique patient number
    const patientNumber = await this.generatePatientNumber();

    // Build data object
    const data: Prisma.PatientCreateInput = {
      patientNumber,
      firstName: dto.firstName,
      lastName: dto.lastName,
      dateOfBirth: new Date(dto.dateOfBirth),
      gender: dto.gender,
      phone: dto.phone,
      email: dto.email,
      address: (dto.address as any) || undefined,
      emergencyContact: (dto.emergencyContact as any) || undefined,
      insuranceInfo: (dto.insuranceInfo as any) || undefined,
      medicalHistory: (dto.medicalHistory as any) || undefined,
      allergies: dto.allergies || [],
      bloodGroup: dto.bloodGroup,
      isActive: dto.isActive ?? true,
    };

    const patient = await this.prisma.patient.create({
      data,
    });

    // Log audit entry for compliance (HIPAA, GDPR, Kenya DPA)
    if (auditContext) {
      await this.auditService.log({
        userId: auditContext.userId || null,
        action: 'CREATE' as AuditAction,
        resource: 'Patient',
        resourceId: patient.id,
        resourceLabel: `${patient.firstName} ${patient.lastName} (${patient.patientNumber})`,
        status: 'SUCCESS',
        ipAddress: auditContext.ipAddress || null,
        userAgent: auditContext.userAgent || null,
        changes: {
          created: {
            patientNumber: patient.patientNumber,
            firstName: patient.firstName,
            lastName: patient.lastName,
            // Note: Sensitive data (DOB, medical info) not logged for privacy
          },
        },
      });
    }

    return this.mapToResponseDto(patient);
  }

  /**
   * Get all patients with pagination and filtering
   * @param query Query parameters
   * @param auditContext Audit context (userId, ipAddress, userAgent)
   */
  async findAll(
    query: PatientQueryDto,
    auditContext?: { userId?: string; ipAddress?: string; userAgent?: string },
  ): Promise<PatientListResponseDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.PatientWhereInput = {};

    // Search functionality
    if (query.search) {
      where.OR = [
        { patientNumber: { contains: query.search, mode: 'insensitive' } },
        { firstName: { contains: query.search, mode: 'insensitive' } },
        { lastName: { contains: query.search, mode: 'insensitive' } },
        { phone: { contains: query.search, mode: 'insensitive' } },
        { email: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    // Filter by gender
    if (query.gender) {
      where.gender = query.gender;
    }

    // Filter by active status
    if (query.isActive !== undefined) {
      where.isActive = query.isActive;
    }

    // Filter by blood group
    if (query.bloodGroup) {
      where.bloodGroup = query.bloodGroup;
    }

    // Age filtering (requires date calculation)
    if (query.minAge !== undefined || query.maxAge !== undefined) {
      const today = new Date();
      const dateOfBirthFilter: Prisma.DateTimeFilter = {};
      
      if (query.maxAge !== undefined) {
        const minDate = new Date(today.getFullYear() - query.maxAge - 1, today.getMonth(), today.getDate());
        dateOfBirthFilter.gte = minDate;
      }
      if (query.minAge !== undefined) {
        const maxDate = new Date(today.getFullYear() - query.minAge, today.getMonth(), today.getDate());
        dateOfBirthFilter.lte = maxDate;
      }
      
      where.dateOfBirth = dateOfBirthFilter;
    }

    // Sorting
    const orderBy: Prisma.PatientOrderByWithRelationInput = {};
    if (query.sortBy) {
      orderBy[query.sortBy] = query.sortOrder ?? 'desc';
    } else {
      orderBy.createdAt = 'desc';
    }

    const [patients, total] = await Promise.all([
      this.prisma.patient.findMany({
        where,
        skip,
        take: limit,
        orderBy,
      }),
      this.prisma.patient.count({ where }),
    ]);

    const totalPages = Math.ceil(total / limit);

    // Log audit entry for patient data access (HIPAA requirement)
    if (auditContext) {
      await this.auditService.log({
        userId: auditContext.userId || null,
        action: 'READ' as AuditAction,
        resource: 'Patient',
        resourceId: null, // List operation, no specific patient ID
        resourceLabel: `Patient List Query (${total} results)`,
        status: 'SUCCESS',
        ipAddress: auditContext.ipAddress || null,
        userAgent: auditContext.userAgent || null,
        metadata: {
          query: {
            page,
            limit,
            search: query.search || null,
            filters: {
              gender: query.gender || null,
              bloodGroup: query.bloodGroup || null,
              isActive: query.isActive !== undefined ? query.isActive : null,
            },
          },
          resultCount: total,
        },
      });
    }

    return {
      items: patients.map((patient) => this.mapToResponseDto(patient)),
      total,
      page,
      limit,
      totalPages,
    };
  }

  /**
   * Get a patient by ID
   * @param id Patient ID
   * @param auditContext Audit context (userId, ipAddress, userAgent)
   */
  async findOne(
    id: string,
    auditContext?: { userId?: string; ipAddress?: string; userAgent?: string },
  ): Promise<PatientResponseDto> {
    const patient = await this.prisma.patient.findUnique({
      where: { id },
    });

    if (!patient) {
      // Log failed access attempt
      if (auditContext) {
        await this.auditService.log({
          userId: auditContext.userId || null,
          action: 'READ' as AuditAction,
          resource: 'Patient',
          resourceId: id,
          status: 'FAILURE',
          ipAddress: auditContext.ipAddress || null,
          userAgent: auditContext.userAgent || null,
          metadata: { error: 'Patient not found' },
        });
      }
      throw new NotFoundException(`Patient with ID "${id}" not found`);
    }

    // Log audit entry for patient data access (HIPAA requirement)
    if (auditContext) {
      await this.auditService.log({
        userId: auditContext.userId || null,
        action: 'READ' as AuditAction,
        resource: 'Patient',
        resourceId: patient.id,
        resourceLabel: `${patient.firstName} ${patient.lastName} (${patient.patientNumber})`,
        status: 'SUCCESS',
        ipAddress: auditContext.ipAddress || null,
        userAgent: auditContext.userAgent || null,
      });
    }

    return this.mapToResponseDto(patient);
  }

  /**
   * Get a patient by patient number
   * @param patientNumber Patient number
   * @param auditContext Audit context (userId, ipAddress, userAgent)
   */
  async findByPatientNumber(
    patientNumber: string,
    auditContext?: { userId?: string; ipAddress?: string; userAgent?: string },
  ): Promise<PatientResponseDto> {
    const patient = await this.prisma.patient.findUnique({
      where: { patientNumber },
    });

    if (!patient) {
      // Log failed access attempt
      if (auditContext) {
        await this.auditService.log({
          userId: auditContext.userId || null,
          action: 'READ' as AuditAction,
          resource: 'Patient',
          resourceId: null,
          resourceLabel: `Patient Number: ${patientNumber}`,
          status: 'FAILURE',
          ipAddress: auditContext.ipAddress || null,
          userAgent: auditContext.userAgent || null,
          metadata: { error: 'Patient not found', patientNumber },
        });
      }
      throw new NotFoundException(`Patient with number "${patientNumber}" not found`);
    }

    // Log audit entry for patient data access (HIPAA requirement)
    if (auditContext) {
      await this.auditService.log({
        userId: auditContext.userId || null,
        action: 'READ' as AuditAction,
        resource: 'Patient',
        resourceId: patient.id,
        resourceLabel: `${patient.firstName} ${patient.lastName} (${patient.patientNumber})`,
        status: 'SUCCESS',
        ipAddress: auditContext.ipAddress || null,
        userAgent: auditContext.userAgent || null,
      });
    }

    return this.mapToResponseDto(patient);
  }

  /**
   * Update a patient
   * @param id Patient ID
   * @param dto Update data
   * @param auditContext Audit context (userId, ipAddress, userAgent)
   */
  async update(
    id: string,
    dto: UpdatePatientDto,
    auditContext?: { userId?: string; ipAddress?: string; userAgent?: string },
  ): Promise<PatientResponseDto> {
    // Check if patient exists
    const existing = await this.prisma.patient.findUnique({
      where: { id },
    });

    if (!existing) {
      // Log failed update attempt
      if (auditContext) {
        await this.auditService.log({
          userId: auditContext.userId || null,
          action: 'UPDATE' as AuditAction,
          resource: 'Patient',
          resourceId: id,
          status: 'FAILURE',
          ipAddress: auditContext.ipAddress || null,
          userAgent: auditContext.userAgent || null,
          metadata: { error: 'Patient not found' },
        });
      }
      throw new NotFoundException(`Patient with ID "${id}" not found`);
    }

    // Build update data and track changes for audit
    const data: Prisma.PatientUpdateInput = {};
    const changes: Record<string, { before: any; after: any }> = {};

    if (dto.firstName !== undefined && dto.firstName !== existing.firstName) {
      data.firstName = dto.firstName;
      changes.firstName = { before: existing.firstName, after: dto.firstName };
    }
    if (dto.lastName !== undefined && dto.lastName !== existing.lastName) {
      data.lastName = dto.lastName;
      changes.lastName = { before: existing.lastName, after: dto.lastName };
    }
    if (dto.dateOfBirth !== undefined) {
      const newDob = new Date(dto.dateOfBirth);
      if (newDob.getTime() !== existing.dateOfBirth.getTime()) {
        data.dateOfBirth = newDob;
        changes.dateOfBirth = { before: existing.dateOfBirth, after: newDob };
      }
    }
    if (dto.gender !== undefined && dto.gender !== existing.gender) {
      data.gender = dto.gender;
      changes.gender = { before: existing.gender, after: dto.gender };
    }
    if (dto.phone !== undefined && dto.phone !== existing.phone) {
      data.phone = dto.phone;
      changes.phone = { before: existing.phone, after: dto.phone };
    }
    if (dto.email !== undefined && dto.email !== existing.email) {
      data.email = dto.email;
      changes.email = { before: existing.email, after: dto.email };
    }
    if (dto.address !== undefined) {
      data.address = dto.address as any;
      changes.address = { before: existing.address, after: dto.address };
    }
    if (dto.emergencyContact !== undefined) {
      data.emergencyContact = dto.emergencyContact as any;
      changes.emergencyContact = { before: existing.emergencyContact, after: dto.emergencyContact };
    }
    if (dto.insuranceInfo !== undefined) {
      data.insuranceInfo = dto.insuranceInfo as any;
      changes.insuranceInfo = { before: existing.insuranceInfo, after: dto.insuranceInfo };
    }
    if (dto.medicalHistory !== undefined) {
      data.medicalHistory = dto.medicalHistory as any;
      // Note: Medical history changes logged but content not stored for privacy
      changes.medicalHistory = { before: '***', after: '***' };
    }
    if (dto.allergies !== undefined) {
      data.allergies = dto.allergies;
      changes.allergies = { before: existing.allergies, after: dto.allergies };
    }
    if (dto.bloodGroup !== undefined && dto.bloodGroup !== existing.bloodGroup) {
      data.bloodGroup = dto.bloodGroup;
      changes.bloodGroup = { before: existing.bloodGroup, after: dto.bloodGroup };
    }
    if (dto.isActive !== undefined && dto.isActive !== existing.isActive) {
      data.isActive = dto.isActive;
      changes.isActive = { before: existing.isActive, after: dto.isActive };
    }

    const patient = await this.prisma.patient.update({
      where: { id },
      data,
    });

    // Log audit entry for patient data modification (HIPAA requirement)
    if (auditContext) {
      await this.auditService.log({
        userId: auditContext.userId || null,
        action: 'UPDATE' as AuditAction,
        resource: 'Patient',
        resourceId: patient.id,
        resourceLabel: `${patient.firstName} ${patient.lastName} (${patient.patientNumber})`,
        status: 'SUCCESS',
        ipAddress: auditContext.ipAddress || null,
        userAgent: auditContext.userAgent || null,
        changes: Object.keys(changes).length > 0 ? changes : undefined,
      });
    }

    return this.mapToResponseDto(patient);
  }

  /**
   * Delete a patient (soft delete by setting isActive to false)
   * @param id Patient ID
   * @param auditContext Audit context (userId, ipAddress, userAgent)
   */
  async remove(
    id: string,
    auditContext?: { userId?: string; ipAddress?: string; userAgent?: string },
  ): Promise<void> {
    const patient = await this.prisma.patient.findUnique({
      where: { id },
    });

    if (!patient) {
      // Log failed deletion attempt
      if (auditContext) {
        await this.auditService.log({
          userId: auditContext.userId || null,
          action: 'DELETE' as AuditAction,
          resource: 'Patient',
          resourceId: id,
          status: 'FAILURE',
          ipAddress: auditContext.ipAddress || null,
          userAgent: auditContext.userAgent || null,
          metadata: { error: 'Patient not found' },
        });
      }
      throw new NotFoundException(`Patient with ID "${id}" not found`);
    }

    // Soft delete - set isActive to false
    await this.prisma.patient.update({
      where: { id },
      data: { isActive: false },
    });

    // Log audit entry for patient deactivation (HIPAA requirement)
    if (auditContext) {
      await this.auditService.log({
        userId: auditContext.userId || null,
        action: 'DELETE' as AuditAction,
        resource: 'Patient',
        resourceId: patient.id,
        resourceLabel: `${patient.firstName} ${patient.lastName} (${patient.patientNumber})`,
        status: 'SUCCESS',
        ipAddress: auditContext.ipAddress || null,
        userAgent: auditContext.userAgent || null,
        changes: {
          isActive: { before: true, after: false },
          action: 'Soft delete (deactivated)',
        },
      });
    }
  }

  /**
   * Reactivate a patient
   * @param id Patient ID
   * @param auditContext Audit context (userId, ipAddress, userAgent)
   */
  async reactivate(
    id: string,
    auditContext?: { userId?: string; ipAddress?: string; userAgent?: string },
  ): Promise<PatientResponseDto> {
    const patient = await this.prisma.patient.findUnique({
      where: { id },
    });

    if (!patient) {
      // Log failed reactivation attempt
      if (auditContext) {
        await this.auditService.log({
          userId: auditContext.userId || null,
          action: 'UPDATE' as AuditAction,
          resource: 'Patient',
          resourceId: id,
          status: 'FAILURE',
          ipAddress: auditContext.ipAddress || null,
          userAgent: auditContext.userAgent || null,
          metadata: { error: 'Patient not found', action: 'reactivate' },
        });
      }
      throw new NotFoundException(`Patient with ID "${id}" not found`);
    }

    const updated = await this.prisma.patient.update({
      where: { id },
      data: { isActive: true },
    });

    // Log audit entry for patient reactivation
    if (auditContext) {
      await this.auditService.log({
        userId: auditContext.userId || null,
        action: 'UPDATE' as AuditAction,
        resource: 'Patient',
        resourceId: updated.id,
        resourceLabel: `${updated.firstName} ${updated.lastName} (${updated.patientNumber})`,
        status: 'SUCCESS',
        ipAddress: auditContext.ipAddress || null,
        userAgent: auditContext.userAgent || null,
        changes: {
          isActive: { before: false, after: true },
          action: 'Reactivated',
        },
      });
    }

    return this.mapToResponseDto(updated);
  }

  /**
   * Map Prisma patient to response DTO
   */
  private mapToResponseDto(patient: any): PatientResponseDto {
    return {
      id: patient.id,
      patientNumber: patient.patientNumber,
      firstName: patient.firstName,
      lastName: patient.lastName,
      dateOfBirth: patient.dateOfBirth,
      gender: patient.gender,
      phone: patient.phone,
      email: patient.email,
      address: patient.address,
      emergencyContact: patient.emergencyContact,
      insuranceInfo: patient.insuranceInfo,
      medicalHistory: patient.medicalHistory,
      allergies: patient.allergies,
      bloodGroup: patient.bloodGroup,
      isActive: patient.isActive,
      createdAt: patient.createdAt,
      updatedAt: patient.updatedAt,
    };
  }
}

