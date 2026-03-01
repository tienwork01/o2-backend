import { Module } from '@nestjs/common';
import { CategoryModule } from '../categories/categories.module';
import { SupplierController } from './supplier.controller';
import { SupplierRepository } from './supplier.repository';
import { SupplierService } from './supplier.service';

@Module({
  imports: [
    CategoryModule,
  ],
  providers: [SupplierService, SupplierRepository],
  controllers: [SupplierController],
  exports: [SupplierService, SupplierRepository],
})
export class SupplierModule { }
