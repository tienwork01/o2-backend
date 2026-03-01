import { Module } from '@nestjs/common';
import { ProductModule } from '../products/products.module';
import { TierModule } from '../tiers/tiers.module';
import { LoyaltyPointController } from './loyalty-points.controller';
import { LoyaltyPointRepository } from './loyalty-points.repository';
import { LoyaltyPointService } from './loyalty-points.service';

@Module({
  imports: [ProductModule, TierModule],
  controllers: [LoyaltyPointController],
  providers: [LoyaltyPointService, LoyaltyPointRepository],
  exports: [LoyaltyPointService, LoyaltyPointRepository],
})
export class LoyaltyPointModule {}
