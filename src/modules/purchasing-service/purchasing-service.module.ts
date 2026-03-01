import { Module } from '@nestjs/common';
import { CategoryModule } from './categories/categories.module';
import { ConfigurationModule } from './configurations/configuration.module';
import { OrderModule } from './orders/order.module';
import { PriceModule } from './prices/price.module';
import { PurchasingServiceGrpcController } from './purchasing-service-grpc.controller';
import { StockLimitModule } from './stock-limits/stock-limit.module';
import { SupplierModule } from './suppliers/supplier.module';

@Module({
  imports: [
    CategoryModule,
    SupplierModule,
    PriceModule,
    OrderModule,
    ConfigurationModule,
    StockLimitModule,
  ],
  providers: [],
  controllers: [PurchasingServiceGrpcController],
  exports: [],
})
export class PurchasingServiceModule { }
