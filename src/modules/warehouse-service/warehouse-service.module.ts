import { Module } from '@nestjs/common';
import { CategoriesModule } from './categories/categories.module';
import { ExportRequestItemModule } from './export-request-items/export-request-items.module';
import { ExportRequestsModule } from './export-requests/export-requests.module';
import { ProductStockModule } from './product-stocks/product-stocks.module';
import { ExportTransactionsModule } from './export-transactions/export-transactions.module';
import { ImportRequestItemModule } from './import-request-items/import-request-item.module';
import { ImportRequestModule } from './import-requests/import-request.module';
import { BarcodesModule } from './barcodes/barcodes.module';
import { ImportTransactionModule } from './import-transactions/import-transaction.module';
import { BarcodeStockModule } from './barcode-stocks/barcode-stock.module';
import { WarehouseTransferModule } from './warehouse-transfers/warehouse-transfer.module';
import { ZoneTransferModule } from './zone-transfers/zone-transfer.module';
import { WarehouseServiceGrpcController } from './warehouse-service-grpc.controller';
import { ExportTransactionItemModule } from './export-transaction-items/export-transaction-item.module';
import { ImportTransactionItemModule } from './import-transaction-items/import-transaction-item.module';
import { WarehouseTransferItemModule } from './warehouse-transfer-item/warehouse-transfer-item.module';

@Module({
  imports: [
    CategoriesModule,
    BarcodesModule,
    ProductStockModule,
    ExportRequestsModule,
    ExportRequestItemModule,
    ExportTransactionsModule,
    ImportRequestModule,
    ImportRequestItemModule,
    ImportTransactionModule,
    BarcodeStockModule,
    WarehouseTransferModule,
    ZoneTransferModule,
    ExportTransactionItemModule,
    ImportTransactionItemModule,
    WarehouseTransferItemModule,
  ],
  providers: [],
  controllers: [WarehouseServiceGrpcController],
  exports: [],
})
export class WarehouseServiceModule { }
