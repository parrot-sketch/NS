import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { DispatchController } from './presentation/controllers/dispatch.controller';
import { DispatchService } from './application/services/dispatch.service';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { JwtAuthGuard } from '../auth/presentation/guards/jwt-auth.guard';
import { LocationConfigurationModule } from '../location-configuration/location-configuration.module';
import { InventoryCostingModule } from '../inventory-costing/inventory-costing.module';
import { InventoryModule } from '../inventory/inventory.module';
import { SalesOrderModule } from '../sales-order/sales-order.module';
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
    InventoryCostingModule,
    InventoryModule,
    SalesOrderModule, // Import to use SalesOrderService
  ],
  controllers: [DispatchController],
  providers: [DispatchService, PrismaService, JwtAuthGuard],
  exports: [DispatchService],
})
export class DispatchModule {}
