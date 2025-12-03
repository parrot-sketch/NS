import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';

/**
 * Utility service for generating unique transfer numbers
 */
@Injectable()
export class TransferNumberGenerator {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Generate unique transfer number
   * Format: TRANS-YYYYMM-####
   */
  async generate(): Promise<string> {
    const prefix = 'TRANS';
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');

    // Get count of transfers this month
    const startOfMonth = new Date(year, date.getMonth(), 1);
    const count = await this.prisma.locationTransfer.count({
      where: {
        createdAt: {
          gte: startOfMonth,
        },
      },
    });

    const sequence = String(count + 1).padStart(4, '0');
    return `${prefix}-${year}${month}-${sequence}`;
  }
}









