import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private client: Redis | null;

  constructor(private configService: ConfigService) {
    const redisHost = this.configService.get('REDIS_HOST');
    const redisPort = this.configService.get('REDIS_PORT');

    // Only create Redis client if host is configured
    // If no Redis host is set, we'll work without Redis (throttler uses in-memory storage)
    if (redisHost) {
      this.client = new Redis({
        host: redisHost,
        port: parseInt(redisPort, 10) || 6379,
        password: this.configService.get('REDIS_PASSWORD') || undefined,
        retryStrategy: (times) => {
          // Stop retrying after 10 attempts
          if (times > 10) {
            return null; // Stop retrying
          }
          const delay = Math.min(times * 50, 2000);
          return delay;
        },
        enableOfflineQueue: false,
        maxRetriesPerRequest: null,
        lazyConnect: true,
        connectTimeout: 5000, // 5 second timeout
      });

      // Handle all Redis errors to prevent unhandled error events
      this.client.on('error', (err) => {
        // Silently handle errors - Redis is optional for this app
        // Throttler works without Redis (uses in-memory storage)
        console.warn('Redis connection error (non-critical):', err.message);
      });

      // Connect with error handling
      this.client.connect().catch((err) => {
        console.warn('Redis connection failed, continuing without cache:', err.message);
      });
    } else {
      // No Redis configured - set client to null
      this.client = null;
      console.log(
        'Redis not configured - running without cache (throttler uses in-memory storage)',
      );
    }
  }

  async onModuleInit() {
    // Connection is established automatically
  }

  async onModuleDestroy() {
    if (this.client) {
      try {
        await this.client.quit();
      } catch (error) {
        // Ignore errors during shutdown
      }
    }
  }

  getClient(): Redis | null {
    return this.client || null;
  }

  async get(key: string): Promise<string | null> {
    if (!this.client) return null;
    try {
      return await this.client.get(key);
    } catch (error) {
      console.warn('Redis get error (non-critical):', error.message);
      return null;
    }
  }

  async set(key: string, value: string, ttl?: number): Promise<void> {
    if (!this.client) return;
    try {
      if (ttl) {
        await this.client.setex(key, ttl, value);
      } else {
        await this.client.set(key, value);
      }
    } catch (error) {
      console.warn('Redis set error (non-critical):', error.message);
    }
  }

  async del(key: string): Promise<void> {
    if (!this.client) return;
    try {
      await this.client.del(key);
    } catch (error) {
      console.warn('Redis del error (non-critical):', error.message);
    }
  }

  async exists(key: string): Promise<boolean> {
    if (!this.client) return false;
    try {
      const result = await this.client.exists(key);
      return result === 1;
    } catch (error) {
      console.warn('Redis exists error (non-critical):', error.message);
      return false;
    }
  }
}
