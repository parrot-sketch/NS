import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { LocationTransferController } from './presentation/controllers/location-transfer.controller';
import { LocationTransferService } from './application/services/location-transfer.service';
import { TransferRequestService } from './application/services/transfer-request.service';
import { TransferApprovalService } from './application/services/transfer-approval.service';
import { TransferExecutionService } from './application/services/transfer-execution.service';
import { TransferQueryService } from './application/services/transfer-query.service';
import { TransferValidationService } from './application/services/transfer-validation.service';
import { TransferNumberGenerator } from './application/utils/transfer-number-generator';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { JwtAuthGuard } from '../auth/presentation/guards/jwt-auth.guard';
import { LocationConfigurationModule } from '../location-configuration/location-configuration.module';
import { InventoryCostingModule } from '../inventory-costing/inventory-costing.module';
import { InventoryModule } from '../inventory/inventory.module';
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
  ],
  controllers: [LocationTransferController],
  providers: [
    LocationTransferService,
    TransferRequestService,
    TransferApprovalService,
    TransferExecutionService,
    TransferQueryService,
    TransferValidationService,
    TransferNumberGenerator,
    PrismaService,
    JwtAuthGuard,
  ],
  exports: [LocationTransferService],
})
export class LocationTransferModule {}

