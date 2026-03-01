import {
  RedisOptions,
} from '@n-configs/module-configs';
import { HttpModule } from '@nestjs/axios';
import { BullModule } from '@nestjs/bullmq';
import { CacheModule } from '@nestjs/cache-manager';
import { Module } from '@nestjs/common';
import { EventTrackerController } from './event-tracker/event-tracker.controller';
import { EventTrackerService } from './event-tracker/event-tracker.service';

import { EVENT_TRACKER_SERVICE_QUEUE } from './common/constant';
import { EventTrackerProcessor } from './event-tracker/event-tracker.processor';
import { EventTrackerRepository } from './event-tracker/event-tracker.repository';
import { LarkService } from './lark/lark.service';
import { RequestLogRepository } from './request-log/request-log.repository';
import { RequestLogService } from './request-log/request-log.service';

@Module({
  imports: [
    HttpModule,
    CacheModule.registerAsync(RedisOptions),
    BullModule.registerQueue({
      name: EVENT_TRACKER_SERVICE_QUEUE,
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
  providers: [EventTrackerService, EventTrackerRepository, LarkService, EventTrackerProcessor, RequestLogService, RequestLogRepository],
  exports: [EventTrackerService, LarkService, RequestLogService],
  controllers: [EventTrackerController],
})
export class EventTrackerServiceModule { }
