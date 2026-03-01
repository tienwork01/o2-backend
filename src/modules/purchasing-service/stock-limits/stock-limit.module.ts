import { Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { grpcClientOptions } from 'grpc-client.options';
import { CategoryModule } from '../categories/categories.module';
import { ConfigurationModule } from '../configurations/configuration.module';
import { ConfigurationRepository } from '../configurations/configuration.repository';
import { StockLimitController } from './stock-limit.controller';
import { StockLimitJob } from './stock-limit.job';
import { StockLimitRepository } from './stock-limit.repository';
import { StockLimitService } from './stock-limit.service';

@Module({
  imports: [
    CategoryModule,
    ConfigurationModule,
    ClientsModule.registerAsync([
      {
        name: 'WAREHOUSE_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('warehouse-services.proto') }),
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
  ],
  providers: [
    StockLimitService,
    StockLimitRepository,
    ConfigurationRepository,
    ...(process.env.JOB_INSTANCE === 'true' ? [StockLimitJob] : []),
  ],
  controllers: [StockLimitController],
  exports: [
    StockLimitService,
    StockLimitRepository,
  ],
})
export class StockLimitModule { }
