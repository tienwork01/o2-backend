/* eslint-disable import/no-cycle */
import { Module, forwardRef } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { grpcClientOptions } from 'grpc-client.options';
import { BarcodeStockModule } from '../barcode-stocks/barcode-stock.module';
import { BarcodesModule } from '../barcodes/barcodes.module';
import { CategoriesModule } from '../categories/categories.module';
import { ImportRequestItemModule } from '../import-request-items/import-request-item.module';
import { ImportRequestModule } from '../import-requests/import-request.module';
import { ImportTransactionItemModule } from '../import-transaction-items/import-transaction-item.module';
import { ProductStockModule } from '../product-stocks/product-stocks.module';
import { WarehouseTransferModule } from '../warehouse-transfers/warehouse-transfer.module';
import { ImportTransactionController } from './import-transaction.controller';
import { ImportTransactionRepository } from './import-transaction.repository';
import { ImportTransactionService } from './import-transaction.service';

@Module({
  imports: [
    CategoriesModule,
    BarcodesModule,
    ImportRequestItemModule,
    BarcodeStockModule,
    ProductStockModule,
    forwardRef(() => ImportRequestModule),
    ImportTransactionItemModule,
    WarehouseTransferModule,
    ClientsModule.registerAsync([
      {
        name: 'PRODUCT_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('product-services.proto') }),
        inject: [],
      },
      {
        name: 'ORDER_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('order-services.proto') }),
        inject: [],
      },
    ]),
  ],
  controllers: [ImportTransactionController],
  providers: [ImportTransactionService, ImportTransactionRepository],
  exports: [ImportTransactionService, ImportTransactionRepository],
})
export class ImportTransactionModule { }
