import { Module } from '@nestjs/common';
import { ProductTypeRepository } from './product-types.repository';
import { ProductTypeService } from './product-types.service';

@Module({
  imports: [],
  providers: [ProductTypeService, ProductTypeRepository],
  exports: [ProductTypeService, ProductTypeRepository],
})
export class ProductTypesModule {}
