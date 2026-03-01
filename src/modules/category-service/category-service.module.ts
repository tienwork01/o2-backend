import { Module } from '@nestjs/common';
import { CategoriesModule } from './categories/categories.module';
import { MobileCategoriesModule } from './mobile-categories/mobile-categories.module';
import { ProductServiceVisitTypesModule } from './product-service-visit-types/product-service-visit-types.module';
import { CategoryServiceGrpcController } from './category-service-grpc.controller';

@Module({
  imports: [CategoriesModule, MobileCategoriesModule, ProductServiceVisitTypesModule],
  providers: [],
  controllers: [CategoryServiceGrpcController],
  exports: [],
})
export class CateServiceModule {}
