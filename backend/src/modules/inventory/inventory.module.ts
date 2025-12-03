import { Module } from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { LocationConfigurationModule } from '../location-configuration/location-configuration.module';
import { InventoryCostingModule } from '../inventory-costing/inventory-costing.module';
import { StockService } from './application/services/stock.service';
import { StockOperationService } from './application/services/stock-operation.service';
import { StockQueryService } from './application/services/stock-query.service';
import { StockValidationService } from './application/services/stock-validation.service';
import { StockTransactionService } from './application/services/stock-transaction.service';

@Module({
  imports: [LocationConfigurationModule, InventoryCostingModule],
  providers: [
    PrismaService,
    StockService,
    StockOperationService,
    StockQueryService,
    StockValidationService,
    StockTransactionService,
  ],
  controllers: [],
  exports: [
    StockService,
    StockOperationService,
    StockQueryService,
    StockValidationService,
    StockTransactionService,
  ],
})
export class InventoryModule {}
