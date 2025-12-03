import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PurchaseReceiveController } from './presentation/controllers/purchase-receive.controller';
import { PurchaseReceiveService } from './application/services/purchase-receive.service';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { LocationConfigurationModule } from '../location-configuration/location-configuration.module';
import { InventoryModule } from '../inventory/inventory.module';

@Module({
  imports: [JwtModule, LocationConfigurationModule, InventoryModule],
  controllers: [PurchaseReceiveController],
  providers: [PurchaseReceiveService, PrismaService],
  exports: [PurchaseReceiveService],
})
export class PurchaseReceiveModule {}
