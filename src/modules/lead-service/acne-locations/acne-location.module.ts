import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { QUEUE_NAME } from '@n-constants';
import { AcneLocationController } from './acne-location.controller';
import { AcneLocationsRepository } from './acne-location.repository';
import { AcneLocationService } from './acne-location.service';

@Module({
  imports: [
    BullModule.registerQueue({
      name: QUEUE_NAME.UPDATE_LEAD_ACNE_LEVEL,
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 1000,
        },
        removeOnComplete: true,
        removeOnFail: true,
      },
    }),
  ],
  controllers: [AcneLocationController],
  providers: [AcneLocationsRepository, AcneLocationService],
  exports: [AcneLocationsRepository, AcneLocationService],
})
export class AcneLocationModule { }

