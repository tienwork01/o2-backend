import { PrismaService } from '@n-database/prisma/prisma.service';
import { Module } from '@nestjs/common';
import { ProductCategoryController } from './product-categories.controller';
import { ProductCategoryRepository } from './product-categories.repository';
import { ProductCategoriesService } from './product-categories.service';

@Module({
  imports: [],
  providers: [
    PrismaService,
    ProductCategoryRepository,
    ProductCategoriesService,
  ],
  controllers: [ProductCategoryController],
  exports: [ProductCategoryRepository, ProductCategoriesService],
})
export class ProductCategoriesModule {}
