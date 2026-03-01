/* eslint-disable import/no-cycle */
import { Module, forwardRef } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { grpcClientOptions } from 'grpc-client.options';
import { CategoriesModule } from '../categories/categories.module';
import { ExportTransactionsModule } from '../export-transactions/export-transactions.module';
import { ImportRequestModule } from '../import-requests/import-request.module';
import { ImportTransactionModule } from '../import-transactions/import-transaction.module';
import { ProductStockModule } from '../product-stocks/product-stocks.module';
import { WarehouseTransferModule } from '../warehouse-transfers/warehouse-transfer.module';
import { ExportRequestsController } from './export-requests.controller';
import { ExportRequestsRepository } from './export-requests.repository';
import { ExportRequestsService } from './export-requests.service';

@Module({
  imports: [
    CategoriesModule,
    ProductStockModule,
    ImportRequestModule,
    ImportTransactionModule,
    forwardRef(() => ExportTransactionsModule),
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
  controllers: [ExportRequestsController],
  providers: [ExportRequestsService, ExportRequestsRepository],
  exports: [ExportRequestsService, ExportRequestsRepository],
})
export class ExportRequestsModule { }
