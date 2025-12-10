import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor(private configService: ConfigService) {
    super({
      datasources: {
        db: {
          url: PrismaService.buildConnectionString(
            configService.get<string>('DATABASE_URL') || '',
          ),
        },
      },
      log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
    });
  }

  /**
   * Build connection string with connection pooling parameters
   * For RDS db.t4g.micro: ~87 max connections
   * Reserve connections for migrations and admin: ~10
   * Available for app: ~77 connections
   * Use conservative connection pooling: connection_limit=5, pool_timeout=10
   * 
   * Reduced from 10 to 5 to prevent connection exhaustion:
   * - Multiple ECS tasks can run simultaneously
   * - Each task should use minimal connections
   * - Prisma manages connection pooling internally
   * 
   * Prisma connection pool settings:
   * - connection_limit: Max connections per Prisma instance (should be much less than DB max)
   * - pool_timeout: Timeout in seconds for getting a connection from the pool
   */
  private static buildConnectionString(baseUrl: string): string {
    if (!baseUrl) return baseUrl;

    // Check if connection pool params already exist
    if (baseUrl.includes('connection_limit=') || baseUrl.includes('pool_timeout=')) {
      return baseUrl; // Already configured
    }

    // Append connection pool parameters (reduced limit to prevent exhaustion)
    const separator = baseUrl.includes('?') ? '&' : '?';
    return `${baseUrl}${separator}connection_limit=5&pool_timeout=10`;
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}









