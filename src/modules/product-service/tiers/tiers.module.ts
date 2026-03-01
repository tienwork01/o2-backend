import { Module } from '@nestjs/common';
import { TierRepository } from './tiers.repository';
import { TierService } from './tiers.service';

@Module({
  imports: [],
  providers: [TierService, TierRepository],
  exports: [TierRepository],
})
export class TierModule { }
