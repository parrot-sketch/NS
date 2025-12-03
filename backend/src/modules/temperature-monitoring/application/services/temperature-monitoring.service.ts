import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, TemperatureSource, TemperatureUnit } from '@prisma/client';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { CreateTemperatureReadingDto } from '../../presentation/dtos/temperature/create-temperature-reading.dto';
import { TemperatureQueryDto } from '../../presentation/dtos/temperature/temperature-query.dto';
import {
  TemperatureReadingListResponseDto,
  TemperatureReadingResponseDto,
} from '../../presentation/dtos/temperature/temperature-response.dto';

const temperatureInclude = {
  location: {
    select: { id: true, name: true, code: true, isActive: true },
  },
} as const satisfies Prisma.TemperatureReadingInclude;

type TemperatureReadingWithRelations = Prisma.TemperatureReadingGetPayload<{
  include: typeof temperatureInclude;
}>;

@Injectable()
export class TemperatureMonitoringService {
  constructor(private readonly prisma: PrismaService) {}

  private readonly includeMap = temperatureInclude;

  private mapToResponse(reading: TemperatureReadingWithRelations): TemperatureReadingResponseDto {
    return {
      id: reading.id,
      locationId: reading.location.id,
      locationName: reading.location.name,
      recordedAt: reading.recordedAt,
      temperature: Number(reading.temperature),
      unit: reading.unit as TemperatureUnit,
      humidity: reading.humidity != null ? Number(reading.humidity) : null,
      source: reading.source as TemperatureSource,
      notes: reading.notes,
      createdAt: reading.createdAt,
    };
  }

  async recordReading(dto: CreateTemperatureReadingDto): Promise<TemperatureReadingResponseDto> {
    const location = await this.prisma.location.findUnique({
      where: { id: dto.locationId },
      select: {
        id: true,
        name: true,
        isActive: true,
        configuration: { select: { requiresTemperatureControl: true } },
      },
    });

    if (!location) {
      throw new NotFoundException('Location not found');
    }

    if (!location.isActive) {
      throw new BadRequestException('Cannot record readings for inactive locations');
    }

    if (
      location.configuration?.requiresTemperatureControl !== false &&
      location.configuration?.requiresTemperatureControl !== undefined
    ) {
      // If temperature control required, continue normally. No-op placeholder (future rule checks).
    }

    const recordedAt = dto.recordedAt ? new Date(dto.recordedAt) : new Date();

    const reading = await this.prisma.temperatureReading.create({
      data: {
        locationId: dto.locationId,
        recordedAt,
        temperature: dto.temperature,
        unit: dto.unit || TemperatureUnit.CELSIUS,
        humidity: dto.humidity,
        source: dto.source || TemperatureSource.MANUAL,
        notes: dto.notes,
      },
      include: this.includeMap,
    });

    return this.mapToResponse(reading);
  }

  async findAll(query: TemperatureQueryDto): Promise<TemperatureReadingListResponseDto> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 50;
    const skip = (page - 1) * limit;

    const where: Prisma.TemperatureReadingWhereInput = {};
    if (query.locationId) where.locationId = query.locationId;
    if (query.source) where.source = query.source;
    if (query.dateFrom || query.dateTo) {
      where.recordedAt = {};
      if (query.dateFrom) where.recordedAt.gte = new Date(query.dateFrom);
      if (query.dateTo) where.recordedAt.lte = new Date(query.dateTo);
    }

    const [items, total] = await this.prisma.$transaction([
      this.prisma.temperatureReading.findMany({
        where,
        include: this.includeMap,
        orderBy: { recordedAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.temperatureReading.count({ where }),
    ]);

    return {
      items: items.map((reading) => this.mapToResponse(reading)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(id: string): Promise<TemperatureReadingResponseDto> {
    const reading = await this.prisma.temperatureReading.findUnique({
      where: { id },
      include: this.includeMap,
    });

    if (!reading) {
      throw new NotFoundException('Temperature reading not found');
    }

    return this.mapToResponse(reading);
  }
}
