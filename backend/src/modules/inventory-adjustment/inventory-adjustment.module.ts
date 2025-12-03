import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { InventoryAdjustmentController } from './presentation/controllers/inventory-adjustment.controller';
import { InventoryAdjustmentService } from './application/services/inventory-adjustment.service';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { JwtAuthGuard } from '../auth/presentation/guards/jwt-auth.guard';
import { LocationConfigurationModule } from '../location-configuration/location-configuration.module';
import { InventoryModule } from '../inventory/inventory.module';
import { AuditModule } from '../audit/audit.module';
import { NotificationModule } from '../notification/notification.module';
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
    InventoryModule,
    AuditModule,
    NotificationModule,
  ],
  controllers: [InventoryAdjustmentController],
  providers: [InventoryAdjustmentService, PrismaService, JwtAuthGuard],
  exports: [InventoryAdjustmentService],
})
export class InventoryAdjustmentModule {}
