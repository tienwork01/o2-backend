import { EventTrackerServiceModule } from '@n-modules/event-tracker-service/event-tracker-service.module';
import { Module } from '@nestjs/common';
import { CategoriesModule } from '../categories/categories.module';
import { PrescriptionProductHistoriesRepository } from './prescription-product-histories.repository';
import { PrescriptionProductController } from './prescription-product.controller';
import { PrescriptionProductRepository } from './prescription-product.repository';
import { PrescriptionProductService } from './prescription-product.service';
import { PrescriptionProductSubscriber } from './prescription-product.subcriber';

@Module({
  imports: [CategoriesModule, EventTrackerServiceModule],
  controllers: [
    PrescriptionProductController,
    ...(process.env.JOB_INSTANCE === 'true' || (process.env.JOB_FEATURE_FLAG && process.env.JOB_FEATURE_FLAG.split(',').includes('integration-prescription')) ? [PrescriptionProductSubscriber] : []),
  ],
  providers: [
    PrescriptionProductService,
    PrescriptionProductRepository,
    ...(process.env.JOB_INSTANCE === 'true' || (process.env.JOB_FEATURE_FLAG && process.env.JOB_FEATURE_FLAG.split(',').includes('integration-prescription')) ? [PrescriptionProductSubscriber] : []),
    PrescriptionProductHistoriesRepository,
  ],
  exports: [PrescriptionProductService, PrescriptionProductRepository],
})
export class PrescriptionProductModule { }
