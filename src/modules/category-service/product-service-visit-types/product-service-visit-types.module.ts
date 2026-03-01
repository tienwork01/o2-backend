import { Module } from '@nestjs/common';
import { PrismaModule } from '@n-database/prisma/prisma.module';
import { ProductServiceVisitTypesController } from './product-service-visit-types.controller';
import { ProductServiceVisitTypesRepository } from './product-service-visit-types.repository';
import { ProductServiceVisitTypesService } from './product-service-visit-types.service';

@Module({
  imports: [PrismaModule],
  controllers: [ProductServiceVisitTypesController],
  providers: [ProductServiceVisitTypesService, ProductServiceVisitTypesRepository],
})
export class ProductServiceVisitTypesModule { }
