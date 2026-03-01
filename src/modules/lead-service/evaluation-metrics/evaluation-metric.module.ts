import { QUEUE_NAME } from '@n-constants';
import { EventTrackerServiceModule } from '@n-modules/event-tracker-service/event-tracker-service.module';
import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { StatusRepository } from '../statuses/status.repository';
import { EvaluationMetricController } from './evaluation-metric.controller';
import { EvaluationMetricsRepository } from './evaluation-metric.repository';
import { EvaluationMetricService } from './evaluation-metric.service';

@Module({
  controllers: [EvaluationMetricController],
  providers: [EvaluationMetricsRepository, EvaluationMetricService, StatusRepository],
  imports: [
    EventTrackerServiceModule,
    BullModule.registerQueue({
      name: QUEUE_NAME.LEAD_SCORE_UPDATE,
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
  exports: [EvaluationMetricsRepository, EvaluationMetricService],
})
export class EvaluationMetricModule { }
