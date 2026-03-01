import { Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { grpcClientOptions } from 'grpc-client.options';
import { CustomerIdConditionsRepository } from './customer-id-conditions.repository';
import { CustomerIdConditionsService } from './customer-id-conditions.service';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: 'CUSTOMER_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('customer-services.proto') }),
        inject: [],
      },
    ]),
  ],
  providers: [CustomerIdConditionsService, CustomerIdConditionsRepository],
  exports: [CustomerIdConditionsService, CustomerIdConditionsRepository],
})
export class CustomerIdConditionsModule { }
