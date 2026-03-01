import { Module } from '@nestjs/common';
import { OrderModule } from './orders/orders.module';
import { CategoryModule } from './categories/categories.module';
import { ItemModule } from './items/items.module';
import { PaymentModule } from './payments/payments.module';
import { OrderServiceGrpcController } from './order-service-grpc.controller';
import { ProductUsageModule } from './product-usage/product-usage.module';
import { OrderQueueJobsModule } from './queue-jobs/queue-jobs.module';
import { MobileOrderModule } from './mobile-order/mobile-order.module';

@Module({
  imports: [
    OrderModule,
    CategoryModule,
    ItemModule,
    PaymentModule,
    ProductUsageModule,
    OrderQueueJobsModule,
    MobileOrderModule,
  ],
  providers: [],
  controllers: [OrderServiceGrpcController],
  exports: [],
})
export class OrderServiceModule { }
