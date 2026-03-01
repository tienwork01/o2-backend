import { Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { grpcClientOptions } from 'grpc-client.options';
import { InvoiceProductsController } from './invoice-products.controller';
import { InvoiceProductsRepository } from './invoice-products.repository';
import { InvoiceProductsService } from './invoice-products.service';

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
  controllers: [InvoiceProductsController],
  providers: [InvoiceProductsService, InvoiceProductsRepository],
  exports: [InvoiceProductsService, InvoiceProductsRepository],
})
export class InvoiceProductModule { }
