import { ClsPluginTransactional } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { CacheModule } from '@nestjs/cache-manager';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { ClsModule } from 'nestjs-cls';
import { LoggerModule } from 'nestjs-pino';

import appConfig from '@n-configs/env/app.config';
import databaseConfig from '@n-configs/env/database.config';
import emailConfig from '@n-configs/env/email.config';
import validate from '@n-configs/env/env.validation';
import redisConfig from '@n-configs/env/redis.config';
import {
  JwtOptions,
  LoggerOptions,
  RedisOptions,
} from '@n-configs/module-configs';

import { PrismaModule } from '@n-database/prisma/prisma.module';
import { RequestInterceptor, ResponseInterceptor } from '@n-interceptors';
import { TierJobService } from '@n-jobs/sync-tiers.product-service';
import { AutoUpdateAppointmentStatusJobService } from '@n-jobs/update-appointment-status.schedule-service';
import { AuthServiceModule } from '@n-modules/auth-service/auth-service.module';
import { CateServiceModule } from '@n-modules/category-service/category-service.module';
import { CustomerServiceModule } from '@n-modules/customer-service/customer-service.module';
import { OrderServiceModule } from '@n-modules/order-service/order-service.module';
import { ProductServiceModule } from '@n-modules/product-service/product-service.module';
import { ScheduleServiceModule } from '@n-modules/schedule-service/schedule-service.module';

import { PrismaService } from '@n-database/prisma/prisma.service';

// import { SyncBarcodeStocksToProductStocksService } from '@n-jobs/sync-barcode-stocks-to-product-stocks';
// import larkConfig from '@n-configs/env/lark.config';
import { AllExceptionFilter } from '@n-exceptions';
import { SyncBarcodeStocksToProductStocksService } from '@n-jobs/sync-barcode-stocks-to-product-stocks';
import { ComplaintServiceModule } from '@n-modules/complaint-service/complaint-service.module';
import { EventTrackerServiceModule } from '@n-modules/event-tracker-service/event-tracker-service.module';
import { FormServiceModule } from '@n-modules/form-service/form-service.module';
import { ProvinceServiceModule } from '@n-modules/province-service/province-service.module';
import { ReportsServiceModule } from '@n-modules/report-service/reports.module';
import { SharedServiceModule } from '@n-modules/shared-service/shared.module';
import { ScheduleModule } from '@nestjs/schedule';
// import { ScheduledJobService } from '@n-jobs/sync-categories.auth-service';
import { UpdateStudentMemberGroup } from '@n-jobs/update-student-member-group';
import { NotificationServiceModule } from '@n-modules/notification-service/notification-service.module';
// import { ReportJob } from '@n-modules/report-service/jobs/report.job';
import misaConfig from '@n-configs/env/misa.config';
// import { ConvertLoyaltyPointsToVouchers } from '@n-jobs/convert-loyalty-points-to-vouchers';
import { UpdateProductConsumableStatus } from '@n-jobs/update-product-consumable-status';
import { IntegrationServiceModule } from '@n-modules/integration-service/integration-service.module';
import { MobileServiceModule } from '@n-modules/mobile-service/mobile-service.module';
import { PrintingServiceModule } from '@n-modules/printing-service/printing.module';
import { PromotionServiceModule } from '@n-modules/promotion-service/promotion-service.module';
import { PurchasingServiceModule } from '@n-modules/purchasing-service/purchasing-service.module';
import { FeatureFlagsModule } from '@n-modules/shared-service/feature-flags/feature-flags.module';
import { UploadServiceModule } from '@n-modules/upload-service/upload-service.module';
import { BullModule } from '@nestjs/bullmq';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { CallServiceModule } from './modules/call-service/call-service.module';
import { ClinicServiceModule } from './modules/clinic-service/clinic-service.module';
import { LeadServiceModule } from './modules/lead-service/lead-service.module';
import { WarehouseServiceModule } from './modules/warehouse-service/warehouse-service.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
      load: [appConfig, databaseConfig, emailConfig, redisConfig,
        misaConfig,
        // larkConfig
      ],
      validate,
    }),
    ScheduleModule.forRoot(),
    CacheModule.registerAsync(RedisOptions),
    JwtModule.registerAsync(JwtOptions),
    LoggerModule.forRoot(LoggerOptions),
    ClsModule.forRoot({
      // #todo: config adapter to use both prisma and kysely
      plugins: [
        new ClsPluginTransactional({
          imports: [
            // module in which the PrismaClient is provided
            PrismaModule,
          ],
          adapter: new TransactionalAdapterPrisma({
            // the injection token of the PrismaClient
            prismaInjectionToken: PrismaService,
          }),
        }),
      ],
      global: true,
      middleware: { mount: true },
    }),
    BullModule.forRoot({
      connection: {
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT, 10) || 6379,
      },
    }),
    PrismaModule,
    AuthServiceModule,
    CateServiceModule,
    CustomerServiceModule,
    ScheduleServiceModule,
    ProductServiceModule,
    OrderServiceModule,
    WarehouseServiceModule,
    ClinicServiceModule,
    FormServiceModule,
    ProvinceServiceModule,
    ReportsServiceModule,
    SharedServiceModule,
    CallServiceModule,
    ComplaintServiceModule,
    EventTrackerServiceModule,
    NotificationServiceModule,
    UploadServiceModule,
    PromotionServiceModule,
    PrintingServiceModule,
    PurchasingServiceModule,
    IntegrationServiceModule,
    MobileServiceModule,
    LeadServiceModule,
    FeatureFlagsModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    TierJobService,
    ...(process.env.SYNC_BARCODE_STOCKS_TO_PRODUCT_STOCKS === 'true' ? [SyncBarcodeStocksToProductStocksService] : []),
    ...(process.env.JOB_INSTANCE === 'true' ? [AutoUpdateAppointmentStatusJobService] : []),
    ...(process.env.JOB_INSTANCE === 'true' ? [UpdateStudentMemberGroup] : []),
    // ...(process.env.RUN_CONVERT_LOYALTY_TO_VOUCHER === 'true' ? [ConvertLoyaltyPointsToVouchers] : []),
    ...(process.env.JOB_INSTANCE === 'true' ? [UpdateProductConsumableStatus] : []),
    // ...(process.env.JOB_INSTANCE === 'true' ? [SyncCheckupFormPdfScheduler] : []),
    // SmsReExaminationScheduler,
    // ReportJob,
    // ScheduledJobService,
    {
      provide: APP_INTERCEPTOR,
      useClass: ResponseInterceptor,
    },
    {
      provide: APP_FILTER,
      useClass: AllExceptionFilter,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: RequestInterceptor,
    },
  ],
})
export class AppModule { }
