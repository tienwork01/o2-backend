import { QUEUE_NAME } from '@n-constants';
import { ProductRepository } from '@n-modules/product-service/products/products.repository';
import { BullModule } from '@nestjs/bullmq';
import { forwardRef, Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { grpcClientOptions } from 'grpc-client.options';
import { CategoryModule } from '../categories/categories.module';
import { CustomerIdConditionsModule } from '../customer-id-conditions/customer-id-conditions.module';
import { ProductIdConditionsModule } from '../product-id-conditions/product-id-conditions.module';
import { PromotionController } from './promotion.controller';
import { PromotionRepository } from './promotion.repository';
import { PromotionService } from './promotion.service';
import { PromotionsForOrderRepository } from './promotions-for-order.repository';
import { PromotionsForOrderService } from './promotions-for-order.service';
import { UpdatePromotionStatus } from './update-promotion-status.processor';
// eslint-disable-next-line import/no-cycle
import { AmbassadorModule } from '../ambassadors/ambassador.module';
import { PromotionJob } from './promotion.job';

@Module({
  imports: [
    CategoryModule,
    CustomerIdConditionsModule,
    ProductIdConditionsModule,
    forwardRef(() => AmbassadorModule),
    ClientsModule.registerAsync([
      {
        name: 'CUSTOMER_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('customer-services.proto') }),
        inject: [],
      },
      {
        name: 'ORDER_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('order-services.proto') }),
        inject: [],
      },
      {
        name: 'PRODUCT_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('product-services.proto') }),
        inject: [],
      },
    ]),
    BullModule.forRoot({
      connection: {
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT, 10) || 6379,
      },
    }),
    BullModule.registerQueue({
      name: QUEUE_NAME.PROMOTION,
      defaultJobOptions: {
        delay: 5000,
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
  providers: [PromotionService, PromotionRepository, ProductRepository, PromotionsForOrderService, PromotionsForOrderRepository,
    ...(process.env.PROCESSOR_INSTANCE === 'true' ? [
      UpdatePromotionStatus,
      PromotionJob,
    ] : []),
  ],
  controllers: [PromotionController],
  exports: [PromotionService, PromotionsForOrderService, PromotionRepository],
})
export class PromotionModule { }
