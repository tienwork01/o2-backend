import { Module } from '@nestjs/common';
import { MobileOrderController } from './mobile-order.controller';
import { MobileOrderRepository } from './mobile-order.repositorty';
import { MobileOrderService } from './mobile-order.service';

@Module({
  imports: [],
  controllers: [MobileOrderController],
  providers: [MobileOrderService, MobileOrderRepository],
})
export class MobileOrderModule {}
