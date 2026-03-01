import { HttpModule } from '@nestjs/axios';
import { forwardRef, Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { grpcClientOptions } from 'grpc-client.options';
import { EventTrackerServiceModule } from '@n-modules/event-tracker-service/event-tracker-service.module';
import { CategoryModule } from '../categories/categories.module';
import { OrderQueueJobsModule } from '../queue-jobs/queue-jobs.module';
import { OrderController } from './orders.controller';
import { OrderRepository } from './orders.repository';
import {
  CancelOrderService,
  CreateOrderService,
  CreateOrderWithPromotionsService,
  GetOrderByIdService,
  OrderService,
  UpdateOrderPaymentService,
} from './services';
import { UpdateOrderWithPromotionsService } from './services/update-order-with-promotions.service';
import { ValidatePromotionService } from './services/validator';

@Module({
  imports: [
    CategoryModule,
    HttpModule,
    EventTrackerServiceModule,
    forwardRef(() => OrderQueueJobsModule),
    ClientsModule.registerAsync([
      {
        name: 'WAREHOUSE_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('warehouse-services.proto') }),
        inject: [],
      },
      {
        name: 'PRODUCT_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('product-services.proto') }),
        inject: [],
      },
      {
        name: 'CUSTOMER_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('customer-services.proto') }),
        inject: [],
      },
      {
        name: 'CLINIC_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('clinic-services.proto') }),
        inject: [],
      },
      {
        name: 'AUTH_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('auth-services.proto') }),
        inject: [],
      },
      {
        name: 'REPORT_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('report-services.proto') }),
        inject: [],
      },
      {
        name: 'PROMOTION_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('promotion-services.proto') }),
        inject: [],
      },
      {
        name: 'INTEGRATION_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('integration-services.proto') }),
        inject: [],
      },
    ]),
  ],
  controllers: [OrderController],
  providers: [
    OrderService,
    CreateOrderWithPromotionsService,
    UpdateOrderPaymentService,
    UpdateOrderWithPromotionsService,
    OrderRepository,
    GetOrderByIdService,
    CancelOrderService,
    ValidatePromotionService,
    CreateOrderService,
  ],
  exports: [
    OrderService,
    CreateOrderWithPromotionsService,
    UpdateOrderWithPromotionsService,
    UpdateOrderPaymentService,
    OrderRepository,
    GetOrderByIdService,
    CancelOrderService,
  ],
})
export class OrderModule { }
