import { Module } from '@nestjs/common';
import { CategoriesModule } from '../categories/categories.module';
import { CommissionTypeModule } from '../commission-types/commission-types.module';
import { ProductModule } from '../products/products.module';
import { CommissionController } from './commissions.controller';
import { CommissionRepository } from './commissions.repository';
import { CommissionService } from './commissions.service';

@Module({
  imports: [CommissionTypeModule, ProductModule, CategoriesModule],
  controllers: [CommissionController],
  providers: [CommissionService, CommissionRepository],
})
export class CommissionModule { }
