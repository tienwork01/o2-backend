import { ProductModule } from '@n-modules/product-service/products/products.module';
import { Module } from '@nestjs/common';
import { CategoriesModule } from '../categories/categories.module';
import { BarcodesController } from './barcodes.controller';
import { BarcodesRepository } from './barcodes.repository';
import { BarcodesService } from './barcodes.service';
import { ProductsSubscriber } from './products.subscriber';

@Module({
  imports: [CategoriesModule, ProductModule],
  controllers: [BarcodesController, ProductsSubscriber],
  providers: [BarcodesService, BarcodesRepository],
  exports: [BarcodesRepository, BarcodesService],
})
export class BarcodesModule { }
