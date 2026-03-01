import { Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { grpcClientOptions } from 'grpc-client.options';
import { SupplierModule } from '../suppliers/supplier.module';
import { PriceController } from './price.controller';
import { PriceRepository } from './price.repository';
import { PriceService } from './price.service';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: 'PRODUCT_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('product-services.proto') }),
        inject: [],
      },
    ]),
    SupplierModule,
  ],
  providers: [PriceService, PriceRepository],
  controllers: [PriceController],
  exports: [PriceService, PriceRepository],
})
export class PriceModule { }
