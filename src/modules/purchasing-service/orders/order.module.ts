import { Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { grpcClientOptions } from 'grpc-client.options';
import { CategoryModule } from '../categories/categories.module';
import { ConfigurationModule } from '../configurations/configuration.module';
import { PriceModule } from '../prices/price.module';
import { StockLimitModule } from '../stock-limits/stock-limit.module';
import { SupplierModule } from '../suppliers/supplier.module';
import { OrderController } from './order.controller';
import { OrderRepository } from './order.repository';
import { OrderService } from './order.service';

@Module({
  imports: [
    PriceModule,
    SupplierModule,
    CategoryModule,
    ConfigurationModule,
    StockLimitModule,
    ClientsModule.registerAsync([
      {
        name: 'PRODUCT_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('product-services.proto') }),
        inject: [],
      },
      {
        name: 'WAREHOUSE_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('warehouse-services.proto') }),
        inject: [],
      },
    ]),
  ],
  controllers: [OrderController],
  providers: [OrderService, OrderRepository],
  exports: [OrderService, OrderRepository],
})
export class OrderModule {}
