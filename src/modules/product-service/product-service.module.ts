import { Module } from '@nestjs/common';
import { ProductModule } from './products/products.module';
import { ProductCategoriesModule } from './product-categories/product-categories.module';
import { ProductTypesModule } from './product-types/product-types.module';
import { ProductPricesModule } from './product-prices/product-price.module';
import { VatModule } from './vat/vat.module';
import { CommissionModule } from './commissions/commissions.module';
import { CommissionTypeModule } from './commission-types/commission-types.module';
import { LoyaltyPointModule } from './loyalty-points/loyalty-points.module';
import { TierModule } from './tiers/tiers.module';
import { ProductServiceGrpcController } from './product-service-grpc.controller';
import { PrescriptionProductModule } from './prescription-product/prescription-product.module';
import { ProductConsumablesModule } from './product-consumables/product-consumables.module';
import { SpecialConsumablesModule } from './special-consumables/special-consumables.module';
import { ConsumableTypesModule } from './consumable-types/consumable-types.module';

@Module({
  imports: [
    ProductCategoriesModule,
    ProductModule,
    ProductTypesModule,
    ProductPricesModule,
    VatModule,
    CommissionModule,
    CommissionTypeModule,
    LoyaltyPointModule,
    TierModule,
    PrescriptionProductModule,
    ProductConsumablesModule,
    SpecialConsumablesModule,
    ConsumableTypesModule,
  ],
  providers: [],
  controllers: [ProductServiceGrpcController],
  exports: [],
})
export class ProductServiceModule { }
