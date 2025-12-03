import { Global, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { RedisService } from './redis.service';

@Global()
@Module({
  imports: [ConfigModule],
  providers: [
    {
      provide: RedisService,
      useFactory: (configService: ConfigService) => {
        try {
          return new RedisService(configService);
        } catch (error) {
          console.warn(
            'Redis service initialization failed, continuing without cache:',
            error.message,
          );
          // Return a mock service that doesn't crash the app
          return {
            getClient: () => null,
            get: async () => null,
            set: async () => {},
            del: async () => {},
            exists: async () => false,
            onModuleInit: async () => {},
            onModuleDestroy: async () => {},
          };
        }
      },
      inject: [ConfigService],
    },
  ],
  exports: [RedisService],
})
export class CacheModule {}
