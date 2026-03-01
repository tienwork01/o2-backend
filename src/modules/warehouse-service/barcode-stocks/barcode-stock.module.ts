import { Module } from '@nestjs/common';
import { CategoriesModule } from '../categories/categories.module';
import { BarcodeStockController } from './barcode-stock.controller';
import { BarcodeStockRepository } from './barcode-stock.repository';
import { BarcodeStockService } from './barcode-stock.service';

@Module({
  imports: [CategoriesModule],
  controllers: [BarcodeStockController],
  providers: [BarcodeStockService, BarcodeStockRepository],
  exports: [BarcodeStockService, BarcodeStockRepository],
})
export class BarcodeStockModule { }
