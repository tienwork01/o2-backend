import { PrismaModule } from '@n-database/prisma/prisma.module';
import { Module } from '@nestjs/common';
import { ProductConsumablesController } from './product-consumables.controller';
import { ProductConsumablesRepository } from './product-consumables.repository';
import { ProductConsumablesService } from './product-consumables.service';

@Module({
  imports: [PrismaModule],
  controllers: [ProductConsumablesController],
  providers: [ProductConsumablesService, ProductConsumablesRepository],
  exports: [ProductConsumablesService],
})
export class ProductConsumablesModule { }
