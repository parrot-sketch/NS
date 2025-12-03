import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { SalesOrderController } from './presentation/controllers/sales-order.controller';
import { SalesOrderService } from './application/services/sales-order.service';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { JwtAuthGuard } from '../auth/presentation/guards/jwt-auth.guard';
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
    InventoryModule,
  ],
  controllers: [SalesOrderController],
  providers: [SalesOrderService, PrismaService, JwtAuthGuard],
  exports: [SalesOrderService],
})
export class SalesOrderModule {}
