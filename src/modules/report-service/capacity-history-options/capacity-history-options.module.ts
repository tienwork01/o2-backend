import { Module } from '@nestjs/common';
import { PrismaModule } from '@n-database/prisma/prisma.module';
import { CapacityHistoryOptionsController } from './capacity-history-options.controller';
import { CapacityHistoryOptionsRepository } from './capacity-history-options.repository';
import { CapacityHistoryOptionsService } from './capacity-history-options.service';

@Module({
  imports: [PrismaModule],
  controllers: [CapacityHistoryOptionsController],
  providers: [CapacityHistoryOptionsService, CapacityHistoryOptionsRepository],
  exports: [CapacityHistoryOptionsService, CapacityHistoryOptionsRepository],
})
export class CapacityHistoryOptionsModule {}
