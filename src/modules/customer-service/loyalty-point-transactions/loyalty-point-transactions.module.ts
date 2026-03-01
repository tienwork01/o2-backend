import { Module } from '@nestjs/common';
import { LoyaltyPointTransactionsController } from './loyalty-point-transactions.controller';
import { LoyaltyPointTransactionsRepository } from './loyalty-point-transactions.repository';
import { LoyaltyPointTransactionsService } from './loyalty-point-transactions.service';

@Module({
  imports: [],
  providers: [LoyaltyPointTransactionsService, LoyaltyPointTransactionsRepository],
  controllers: [LoyaltyPointTransactionsController],
  exports: [LoyaltyPointTransactionsService, LoyaltyPointTransactionsRepository],
})
export class LoyaltyPointTransactionsModule { }
