import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';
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
  constructor(private readonly prisma: PrismaService) {}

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
   */
  async create(dto: CreatePatientDto): Promise<PatientResponseDto> {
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

    return this.mapToResponseDto(patient);
  }

  /**
   * Get all patients with pagination and filtering
   */
  async findAll(query: PatientQueryDto): Promise<PatientListResponseDto> {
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
   */
  async findOne(id: string): Promise<PatientResponseDto> {
    const patient = await this.prisma.patient.findUnique({
      where: { id },
    });

    if (!patient) {
      throw new NotFoundException(`Patient with ID "${id}" not found`);
    }

    return this.mapToResponseDto(patient);
  }

  /**
   * Get a patient by patient number
   */
  async findByPatientNumber(patientNumber: string): Promise<PatientResponseDto> {
    const patient = await this.prisma.patient.findUnique({
      where: { patientNumber },
    });

    if (!patient) {
      throw new NotFoundException(`Patient with number "${patientNumber}" not found`);
    }

    return this.mapToResponseDto(patient);
  }

  /**
   * Update a patient
   */
  async update(id: string, dto: UpdatePatientDto): Promise<PatientResponseDto> {
    // Check if patient exists
    const existing = await this.prisma.patient.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException(`Patient with ID "${id}" not found`);
    }

    // Build update data
    const data: Prisma.PatientUpdateInput = {};

    if (dto.firstName !== undefined) data.firstName = dto.firstName;
    if (dto.lastName !== undefined) data.lastName = dto.lastName;
    if (dto.dateOfBirth !== undefined) data.dateOfBirth = new Date(dto.dateOfBirth);
    if (dto.gender !== undefined) data.gender = dto.gender;
    if (dto.phone !== undefined) data.phone = dto.phone;
    if (dto.email !== undefined) data.email = dto.email;
    if (dto.address !== undefined) data.address = dto.address as any;
    if (dto.emergencyContact !== undefined) data.emergencyContact = dto.emergencyContact as any;
    if (dto.insuranceInfo !== undefined) data.insuranceInfo = dto.insuranceInfo as any;
    if (dto.medicalHistory !== undefined) data.medicalHistory = dto.medicalHistory as any;
    if (dto.allergies !== undefined) data.allergies = dto.allergies;
    if (dto.bloodGroup !== undefined) data.bloodGroup = dto.bloodGroup;
    if (dto.isActive !== undefined) data.isActive = dto.isActive;

    const patient = await this.prisma.patient.update({
      where: { id },
      data,
    });

    return this.mapToResponseDto(patient);
  }

  /**
   * Delete a patient (soft delete by setting isActive to false)
   */
  async remove(id: string): Promise<void> {
    const patient = await this.prisma.patient.findUnique({
      where: { id },
    });

    if (!patient) {
      throw new NotFoundException(`Patient with ID "${id}" not found`);
    }

    // Soft delete - set isActive to false
    await this.prisma.patient.update({
      where: { id },
      data: { isActive: false },
    });
  }

  /**
   * Reactivate a patient
   */
  async reactivate(id: string): Promise<PatientResponseDto> {
    const patient = await this.prisma.patient.findUnique({
      where: { id },
    });

    if (!patient) {
      throw new NotFoundException(`Patient with ID "${id}" not found`);
    }

    const updated = await this.prisma.patient.update({
      where: { id },
      data: { isActive: true },
    });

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

