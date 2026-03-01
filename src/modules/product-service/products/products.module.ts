import { InjectTokens } from '@n-constants/inject-token.constant';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { grpcClientOptions } from 'grpc-client.options';
import { CategoriesModule } from '../categories/categories.module';
import { ProductCategoriesModule } from '../product-categories/product-categories.module';
import { ProductPriceRepository } from '../product-prices/product-price.repository';
import { ProductTypesModule } from '../product-types/product-types.module';
import { ProductController } from './products.controller';
import { ProductRepository } from './products.repository';
import { ProductService } from './products.service';
import { PrescriptionProductModule } from '../prescription-product/prescription-product.module';
import { ConsumableTypesModule } from '../consumable-types/consumable-types.module';

@Module({
  imports: [
    ProductTypesModule,
    ProductCategoriesModule,
    CategoriesModule,
    PrescriptionProductModule,
    ConsumableTypesModule,
    
    ClientsModule.registerAsync({
      clients: [
        {
          name: InjectTokens.PRODUCT_SERVICE,
          inject: [ConfigService],
          useFactory: async (configService: ConfigService) => ({
            transport: Transport.REDIS,
            options: {
              host: configService.get<string>('redis.host'),
              port: configService.get<number>('redis.port'),
              retryAttempts: 5,
              retryDelay: 1000,
            },
          }),
        },
      ],
    }),
    ClientsModule.registerAsync([
      {
        name: 'WAREHOUSE_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('warehouse-services.proto') }),
        inject: [],
      },
    ]),
  ],
  controllers: [ProductController],
  providers: [ProductService, ProductRepository, ProductPriceRepository],
  exports: [ProductService, ProductRepository],
})
export class ProductModule { }
