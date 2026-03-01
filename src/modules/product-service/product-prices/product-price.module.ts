import { Module, forwardRef } from '@nestjs/common';
import { CategoriesModule } from '../categories/categories.module';
// eslint-disable-next-line import/no-cycle
import { ProductModule } from '../products/products.module';
import { VatModule } from '../vat/vat.module';
import { ProductPriceController } from './product-price.controller';
import { ProductPriceRepository } from './product-price.repository';
import { ProductPriceService } from './product-price.service';

@Module({
  imports: [forwardRef(() => ProductModule), CategoriesModule, VatModule],
  controllers: [ProductPriceController],
  providers: [ProductPriceService, ProductPriceRepository],
  exports: [ProductPriceService],
})
export class ProductPricesModule { }
