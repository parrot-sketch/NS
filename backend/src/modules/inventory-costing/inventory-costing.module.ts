import { Module } from '@nestjs/common';
import { InventoryCostingService } from './application/services/inventory-costing.service';
import { PrismaService } from '../../infrastructure/database/prisma.service';

@Module({
  providers: [InventoryCostingService, PrismaService],
  exports: [InventoryCostingService],
})
export class InventoryCostingModule {}

