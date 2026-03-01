/* eslint-disable import/no-cycle */
import { Module, forwardRef } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { grpcClientOptions } from 'grpc-client.options';
import { BarcodeStockModule } from '../barcode-stocks/barcode-stock.module';
import { BarcodesModule } from '../barcodes/barcodes.module';
import { CategoriesModule } from '../categories/categories.module';
import { ExportRequestItemModule } from '../export-request-items/export-request-items.module';
import { ExportRequestsModule } from '../export-requests/export-requests.module';
import { ExportTransactionItemModule } from '../export-transaction-items/export-transaction-item.module';
import { ProductStockModule } from '../product-stocks/product-stocks.module';
import { WarehouseTransferModule } from '../warehouse-transfers/warehouse-transfer.module';
import { ExportTransactionsController } from './export-transactions.controller';
import { ExportTransactionsRepository } from './export-transactions.repository';
import { ExportTransactionsService } from './export-transactions.service';

@Module({
  imports: [
    CategoriesModule,
    forwardRef(() => ExportRequestsModule),
    BarcodesModule,
    BarcodeStockModule,
    ProductStockModule,
    ExportRequestItemModule,
    ExportTransactionItemModule,
    WarehouseTransferModule,
    ClientsModule.registerAsync([
      {
        name: 'ORDER_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('order-services.proto') }),
        inject: [],
      },
      {
        name: 'PRODUCT_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('product-services.proto') }),
        inject: [],
      },
    ]),
  ],
  controllers: [ExportTransactionsController],
  providers: [ExportTransactionsService, ExportTransactionsRepository],
  exports: [ExportTransactionsService, ExportTransactionsRepository],
})
export class ExportTransactionsModule { }
