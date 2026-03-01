import { PrismaModule } from '@n-database/prisma/prisma.module';
import { Module } from '@nestjs/common';
import { ConsumableTypesController } from './consumable-types.controller';
import { ConsumableTypesRepository } from './consumable-types.repository';
import { ConsumableTypesService } from './consumable-types.service';
import { CategoriesModule } from '../categories/categories.module';

@Module({
  imports: [PrismaModule, CategoriesModule],
  controllers: [ConsumableTypesController],
  providers: [ConsumableTypesService, ConsumableTypesRepository],
  exports: [ConsumableTypesService, ConsumableTypesRepository],
})
export class ConsumableTypesModule { }
