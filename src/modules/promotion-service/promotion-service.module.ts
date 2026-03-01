import { Module } from '@nestjs/common';
import { CategoryModule } from './categories/categories.module';
import { PromotionModule } from './promotions/promotion.module';
import { PromotionServiceGrpcController } from './promotion-service-grpc.controller';
import { CustomerIdConditionsModule } from './customer-id-conditions/customer-id-conditions.module';
import { AmbassadorModule } from './ambassadors/ambassador.module';

@Module({
  imports: [
    CategoryModule,
    PromotionModule,
    CustomerIdConditionsModule,
    AmbassadorModule,
  ],
  providers: [],
  controllers: [PromotionServiceGrpcController],
  exports: [],
})
export class PromotionServiceModule { }
