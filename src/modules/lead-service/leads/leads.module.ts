import { QUEUE_NAME } from '@n-constants';
import { BullModule } from '@nestjs/bullmq';
import { forwardRef, Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { grpcClientOptions } from 'grpc-client.options';
import { CampaignModule } from '../campaigns/campaign.module';
import { ChecklistModule } from '../checklist/checklist.module';
import { EvaluationMetricModule } from '../evaluation-metrics/evaluation-metric.module';
import { LesionModule } from '../lesions/lesion.module';
import { AcneLocationModule } from '../acne-locations/acne-location.module';
import { LeadTypeModule } from '../lead-types/lead-type.module';
import { StatusModule } from '../statuses/status.module';
import { LeadController } from './leads.controller';
import { UpdateLeadAcneLevelProcessor, UpdateLeadScoreProcessor } from './leads.processor';
import { LeadRepository } from './leads.repository';
import { LeadService } from './leads.service';
import { AcneLevelModule } from '../acne-levels/acne-level.module';
import { AcneAssessmentModule } from '../acne-assessments/acne-assessment.module';
import { ReadinessAssessmentModule } from '../readiness-assessments/readiness-assessment.module';
import { ReadinessLevelModule } from '../readiness-levels/readiness-level.module';
import { ReadinessStageModule } from '../readiness-stages/readiness-stage.module';
import { ReadinessCriteriaModule } from '../readiness-criteria/readiness-criteria.module';
import { CategoryModule } from '../categories/categories.module';

@Module({
  imports: [
    StatusModule,
    CampaignModule,
    EvaluationMetricModule,
    LeadTypeModule,
    ChecklistModule,
    AcneLocationModule,
    LesionModule,
    CategoryModule,
    AcneLevelModule,
    forwardRef(() => AcneAssessmentModule),
    forwardRef(() => ReadinessAssessmentModule),
    ReadinessLevelModule,
    ReadinessStageModule,
    ReadinessCriteriaModule,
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
    ClientsModule.registerAsync([
      {
        name: 'CUSTOMER_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('customer-services.proto') }),
        inject: [],
      },
      {
        name: 'AUTH_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('auth-services.proto') }),
        inject: [],
      },
    ]),
  ],
  controllers: [LeadController],
  providers: [
    LeadService,
    LeadRepository,
    ...(process.env.JOB_INSTANCE === 'true' ? [UpdateLeadScoreProcessor, UpdateLeadAcneLevelProcessor] : []),
  ],
  exports: [LeadService, LeadRepository],
})
export class LeadModule { }
