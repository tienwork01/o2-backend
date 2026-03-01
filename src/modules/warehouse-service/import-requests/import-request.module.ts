/* eslint-disable import/no-cycle */
import { Module, forwardRef } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { grpcClientOptions } from 'grpc-client.options';
import { CategoriesModule } from '../categories/categories.module';
import { ImportTransactionModule } from '../import-transactions/import-transaction.module';
import { WarehouseTransferModule } from '../warehouse-transfers/warehouse-transfer.module';
import { ImportRequestController } from './import-request.controller';
import { ImportRequestRepository } from './import-request.repository';
import { ImportRequestService } from './import-request.service';

@Module({
  imports: [
    CategoriesModule,
    forwardRef(() => ImportTransactionModule),
    forwardRef(() => WarehouseTransferModule),
    ClientsModule.registerAsync([
      {
        name: 'ORDER',
        useFactory: () => ({ ...grpcClientOptions('order-services.proto') }),
        inject: [],
      },
      {
        name: 'PURCHASING',
        useFactory: () => ({ ...grpcClientOptions('purchasing-services.proto') }),
        inject: [],
      },
    ]),
  ],
  providers: [ImportRequestService, ImportRequestRepository],
  controllers: [ImportRequestController],
  exports: [ImportRequestService, ImportRequestRepository],
})
export class ImportRequestModule { }
