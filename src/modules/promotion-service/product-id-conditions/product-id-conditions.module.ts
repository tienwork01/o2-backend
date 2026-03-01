import { Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { grpcClientOptions } from 'grpc-client.options';
import { ProductIdConditionsRepository } from './product-id-conditions.repository';
import { ProductIdConditionsService } from './product-id-conditions.service';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: 'PRODUCT_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('product-services.proto') }),
        inject: [],
      },
    ]),
  ],
  providers: [ProductIdConditionsService, ProductIdConditionsRepository],
  exports: [ProductIdConditionsService, ProductIdConditionsRepository],
})
export class ProductIdConditionsModule { }
