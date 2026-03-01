import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { QUEUE_NAME } from '@n-constants';
import { LesionController } from './lesion.controller';
import { LesionsRepository } from './lesion.repository';
import { LesionService } from './lesion.service';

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
  controllers: [LesionController],
  providers: [LesionsRepository, LesionService],
  exports: [LesionsRepository, LesionService],
})
export class LesionModule { }

