import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { OrderController } from './presentation/controllers/order.controller';
import { OrderService } from './application/services/order.service';
import { PrismaService } from '../../infrastructure/database/prisma.service';
import { JwtAuthGuard } from '../auth/presentation/guards/jwt-auth.guard';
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
  ],
  controllers: [OrderController],
  providers: [OrderService, PrismaService, JwtAuthGuard],
  exports: [OrderService],
})
export class OrderModule {}
