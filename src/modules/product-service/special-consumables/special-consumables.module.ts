import { PrismaModule } from '@n-database/prisma/prisma.module';
import { Module } from '@nestjs/common';
import { SpecialConsumablesController } from './special-consumables.controller';
import { SpecialConsumablesRepository } from './special-consumables.repository';
import { SpecialConsumablesService } from './special-consumables.service';
import { ProductModule } from '../products/products.module';
import { CategoriesModule } from '../categories/categories.module';
import { ConsumableTypesModule } from '../consumable-types/consumable-types.module';

@Module({
  imports: [PrismaModule, ProductModule, CategoriesModule, ConsumableTypesModule],
  controllers: [SpecialConsumablesController],
  providers: [SpecialConsumablesService, SpecialConsumablesRepository],
  exports: [SpecialConsumablesService],
})
export class SpecialConsumablesModule { }
