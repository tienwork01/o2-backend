import { Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { grpcClientOptions } from 'grpc-client.options';
import { CategoryModule } from '../categories/categories.module';
import { OrderModule } from '../orders/orders.module';
import { ProductUsageController } from './product-usage.controller';
import { ProductUsageRepository } from './product-usage.repository';
import { ProductUsageService } from './product-usage.service';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: 'PRODUCT_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('product-services.proto') }),
        inject: [],
      },
    ]),
    OrderModule,
    CategoryModule,
  ],
  controllers: [ProductUsageController],
  providers: [
    ProductUsageService,
    ProductUsageRepository,
  ],
})
export class ProductUsageModule { }
