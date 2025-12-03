import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { EtimsController } from './presentation/controllers/etims.controller';
import { EtimsService } from './application/services/etims.service';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { MockEtimsApiClient } from './infrastructure/clients/mock-etims-api.client';
import { EtimsApiClient } from './infrastructure/clients/etims-api.client';
import { EtimsApiClientFactory } from './infrastructure/factories/etims-api-client.factory';
import { JwtAuthGuard } from '../auth/presentation/guards/jwt-auth.guard';
import etimsConfig from '../../config/etims.config';
import jwtConfig from '../../config/jwt.config';

@Module({
  imports: [
    ConfigModule.forFeature(etimsConfig),
    ConfigModule.forFeature(jwtConfig),
    JwtModule.registerAsync({
      imports: [ConfigModule.forFeature(jwtConfig)],
      useFactory: async (configService: ConfigService) => {
        const jwt = configService.get('jwt');
        return {
          secret: jwt.secret,
          signOptions: {
            expiresIn: jwt.expiresIn,
          },
        };
      },
      inject: [ConfigService],
    }),
  ],
  controllers: [EtimsController],
  providers: [
    EtimsService,
    PrismaService,
    MockEtimsApiClient,
    EtimsApiClient,
    EtimsApiClientFactory,
    JwtAuthGuard,
  ],
  exports: [EtimsService],
})
export class EtimsModule {}

