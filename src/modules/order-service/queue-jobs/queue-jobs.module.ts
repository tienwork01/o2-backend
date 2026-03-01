import { forwardRef, Module } from '@nestjs/common';
import { OrderModule } from '../orders/orders.module';
import { OrderQueueJobsService } from './order-queue-jobs.service';
import { OrderQueueWorkerService } from './order-queue.worker';

@Module({
  imports: [
    forwardRef(() => OrderModule),
  ],
  providers: [OrderQueueJobsService, OrderQueueWorkerService],
  exports: [OrderQueueJobsService],
})
export class OrderQueueJobsModule { }
