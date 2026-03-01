import { Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { grpcClientOptions } from 'grpc-client.options';
import { BarcodesModule } from '../barcodes/barcodes.module';
import { CategoriesModule } from '../categories/categories.module';
import { ProductStockController } from './product-stocks.controller';
import { ProductStockRepository } from './product-stocks.repository';
import { ProductStockService } from './product-stocks.service';
import { ProductsSubscriber } from './products.subscriber';

@Module({
  imports: [
    BarcodesModule,
    CategoriesModule,
    ClientsModule.registerAsync([
      {
        name: 'PRODUCT_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('product-services.proto') }),
        inject: [],
      },
    ]),
  ],
  controllers: [ProductStockController, ProductsSubscriber],
  providers: [ProductStockService, ProductStockRepository],
  exports: [ProductStockService, ProductStockRepository],
})
export class ProductStockModule { }
