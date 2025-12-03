import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PaymentController } from './presentation/controllers/payment.controller';
import { PaymentService } from './application/services/payment.service';
import { PrismaService } from '../../infrastructure/database/prisma.service';

@Module({
  imports: [JwtModule],
  controllers: [PaymentController],
  providers: [PaymentService, PrismaService],
  exports: [PaymentService],
})
export class PaymentModule {}
