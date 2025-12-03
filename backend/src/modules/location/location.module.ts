import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { LocationController } from './presentation/controllers/location.controller';
import { LocationService } from './application/services/location.service';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { JwtAuthGuard } from '../auth/presentation/guards/jwt-auth.guard';
import { LocationConfigurationModule } from '../location-configuration/location-configuration.module';
import jwtConfig from '../../config/jwt.config';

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
    LocationConfigurationModule,
  ],
  controllers: [LocationController],
  providers: [LocationService, PrismaService, JwtAuthGuard],
  exports: [LocationService],
})
export class LocationModule {}
