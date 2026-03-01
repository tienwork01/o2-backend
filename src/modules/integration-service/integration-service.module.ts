import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { QUEUE_NAME } from '@n-constants';
import { CategoryModule } from './categories/categories.module';
import { IntegrationServiceGrpcController } from './integration-service-grpc.controller';
import { IntegrationProcessor } from './integration.processor';
import { PrescriptionsService } from './prescriptions/prescriptions.service';
import { PrescriptionsModule } from './prescriptions/prescriptions.module';
import { DiseasesModule } from './diseases/diseases.module';
import { CustomerModule } from './customers/customer.module';
import { ElectronicInvoicesModule } from './electronic-invoices/electronic-invoices.module';
import { InvoiceProductModule } from './invoice-products/invoice-products.module';

@Module({
  imports: [
    CategoryModule,
    PrescriptionsModule,
    DiseasesModule,
    CustomerModule,
    ElectronicInvoicesModule,
    InvoiceProductModule,
    BullModule.registerQueue({
      name: QUEUE_NAME.INTEGRATION,
      defaultJobOptions: {
        delay: 3000,
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 1000,
        },
        removeOnComplete: true,
        removeOnFail: true,
      },
    }),
  ],
  providers: [
    ...(process.env.JOB_INSTANCE === 'true' ||
      (process.env.JOB_FEATURE_FLAG
        && process.env.JOB_FEATURE_FLAG.split(',').includes('integration-processor')) ? [IntegrationProcessor] : []),
    PrescriptionsService,
  ],
  controllers: [IntegrationServiceGrpcController],
  exports: [],
})
export class IntegrationServiceModule { }
