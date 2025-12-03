import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { ScheduleModule } from '@nestjs/schedule';
import { DatabaseModule } from './infrastructure/database/database.module';
import { CacheModule } from './infrastructure/cache/cache.module';
import { LoggerModule } from './infrastructure/logger/logger.module';
import { AuthModule } from './modules/auth/auth.module';
import { UserModule } from './modules/user/user.module';
import { ProductModule } from './modules/product/product.module';
import { InventoryModule } from './modules/inventory/inventory.module';
import { SupplierModule } from './modules/supplier/supplier.module';
import { CustomerModule } from './modules/customer/customer.module';
import { SalesOrderModule } from './modules/sales-order/sales-order.module';
import { InvoiceModule } from './modules/invoice/invoice.module';
import { DispatchModule } from './modules/dispatch/dispatch.module';
import { InventoryAdjustmentModule } from './modules/inventory-adjustment/inventory-adjustment.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { OrderModule } from './modules/order/order.module';
import { BillModule } from './modules/bill/bill.module';
import { PurchaseReceiveModule } from './modules/purchase-receive/purchase-receive.module';
import { PaymentModule } from './modules/payment/payment.module';
import { AccountModule } from './modules/account/account.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { AuditModule } from './modules/audit/audit.module';
import { AiModule } from './modules/ai/ai.module';
import { LocationModule } from './modules/location/location.module';
import { LocationConfigurationModule } from './modules/location-configuration/location-configuration.module';
import { LocationTransferModule } from './modules/location-transfer/location-transfer.module';
import { ExpenseModule } from './modules/expense/expense.module';
import { VendorCreditModule } from './modules/vendor-credit/vendor-credit.module';
import { HealthModule } from './health/health.module';
import { SterilizationModule } from './modules/sterilization/sterilization.module';
import { TemperatureMonitoringModule } from './modules/temperature-monitoring/temperature-monitoring.module';
import { NotificationModule } from './modules/notification/notification.module';
import { EtimsModule } from './modules/etims/etims.module';
import { PatientModule } from './modules/patient/patient.module';
import appConfig from './config/app.config';
import jwtConfig from './config/jwt.config';
import etimsConfig from './config/etims.config';

@Module({
  imports: [
    // Configuration
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig, jwtConfig, etimsConfig],
      envFilePath: ['.env.local', '.env'],
    }),

    // Rate Limiting
    ThrottlerModule.forRoot([
      {
        ttl: 60000, // 1 minute
        limit: 100, // 100 requests per minute
      },
    ]),

    // Task Scheduling
    ScheduleModule.forRoot(),

    // Infrastructure
    DatabaseModule,
    CacheModule,
    LoggerModule,

    // Business Modules
    AuthModule,
    UserModule,
    ProductModule,
    InventoryModule,
    SupplierModule,
    CustomerModule,
    SalesOrderModule,
    InvoiceModule,
    DispatchModule,
    InventoryAdjustmentModule,
    DashboardModule,
    OrderModule,
    BillModule,
    PurchaseReceiveModule,
    PaymentModule,
    AccountModule,
    AnalyticsModule,
    AuditModule,
    AiModule,
    LocationModule,
    LocationConfigurationModule,
    LocationTransferModule,
    ExpenseModule,
    VendorCreditModule,
    SterilizationModule,
    TemperatureMonitoringModule,
    NotificationModule,
    EtimsModule,
    PatientModule,

    // Health
    HealthModule,
  ],
})
export class AppModule {}
