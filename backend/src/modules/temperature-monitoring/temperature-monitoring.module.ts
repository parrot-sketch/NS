import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import jwtConfig from '../../config/jwt.config';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { JwtAuthGuard } from '../auth/presentation/guards/jwt-auth.guard';
import { TemperatureMonitoringService } from './application/services/temperature-monitoring.service';
import { TemperatureMonitoringController } from './presentation/controllers/temperature-monitoring.controller';

@Module({
  imports: [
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
  providers: [TemperatureMonitoringService, PrismaService, JwtAuthGuard],
  controllers: [TemperatureMonitoringController],
  exports: [TemperatureMonitoringService],
})
export class TemperatureMonitoringModule {}
