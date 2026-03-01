import { HttpModule } from '@nestjs/axios';
import { forwardRef, Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { grpcClientOptions } from 'grpc-client.options';
import { AmbassadorController } from './ambassador.controller';
import { AmbassadorRepository } from './ambassador.repository';
import { AmbassadorService } from './ambassador.service';
// eslint-disable-next-line import/no-cycle
import { PromotionModule } from '../promotions/promotion.module';

@Module({
  imports: [
    forwardRef(() => PromotionModule),
    HttpModule,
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
        name: 'UPLOAD_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('upload-services.proto') }),
        inject: [],
      },
      {
        name: 'PRODUCT_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('product-services.proto') }),
        inject: [],
      },
    ]),
  ],
  controllers: [AmbassadorController],
  providers: [AmbassadorService, AmbassadorRepository],
  exports: [AmbassadorService, AmbassadorRepository],
})
export class AmbassadorModule { }
