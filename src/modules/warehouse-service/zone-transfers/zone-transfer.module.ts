import { Module, forwardRef } from '@nestjs/common';
import { BarcodeStockModule } from '../barcode-stocks/barcode-stock.module';
import { CategoriesModule } from '../categories/categories.module';
import { ExportRequestsModule } from '../export-requests/export-requests.module';
import { ExportTransactionsModule } from '../export-transactions/export-transactions.module';
import { ImportRequestModule } from '../import-requests/import-request.module';
import { ImportTransactionModule } from '../import-transactions/import-transaction.module';
import { ProductStockModule } from '../product-stocks/product-stocks.module';
import { ZoneTransferController } from './zone-transfer.controller';
import { ZoneTransferRepository } from './zone-transfer.repository';
import { ZoneTransferService } from './zone-transfer.service';

@Module({
  imports: [
    CategoriesModule,
    forwardRef(() => ExportRequestsModule),
    ImportRequestModule,
    BarcodeStockModule,
    ProductStockModule,
    ExportTransactionsModule,
    ImportTransactionModule,
  ],
  controllers: [ZoneTransferController],
  providers: [ZoneTransferService, ZoneTransferRepository],
  exports: [ZoneTransferRepository],
})
export class ZoneTransferModule { }
