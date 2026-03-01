import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { grpcClientOptions } from 'grpc-client.options';
import { ElectronicInvoicesController } from './electronic-invoices.controller';
import { ElectronicInvoiceJob } from './electronic-invoices.job';
import { ElectronicInvoicesRepository } from './electronic-invoices.repository';
import { ElectronicInvoicesService } from './electronic-invoices.service';
// import { OrderModule } from '@n-modules/order-service/orders/orders.module';

@Module({
  imports: [
    HttpModule,
    // OrderModule,
    ClientsModule.registerAsync([
      {
        name: 'CUSTOMER_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('customer-services.proto') }),
        inject: [],
      },
    ]),
  ],
  controllers: [ElectronicInvoicesController],
  providers: [
    ElectronicInvoicesService,
    ElectronicInvoicesRepository,
    ...(process.env.JOB_INSTANCE === 'true' || (process.env.JOB_FEATURE_FLAG && process.env.JOB_FEATURE_FLAG.split(',').includes('electronic-invoice')) ? [ElectronicInvoiceJob] : []),
  ],
  exports: [ElectronicInvoicesService, ElectronicInvoicesRepository],
})
export class ElectronicInvoicesModule { }
