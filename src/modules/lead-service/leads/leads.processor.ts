import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { QUEUE_NAME } from '@n-constants';
import { LeadService } from './leads.service';

@Processor(QUEUE_NAME.LEAD_SCORE_UPDATE)
export class UpdateLeadScoreProcessor extends WorkerHost {
  constructor(private readonly leadService: LeadService) {
    super();
  }

  async process(job: Job): Promise<any> {
    const { platformId, evaluationMetricId } = job.data;
    await this.leadService.updateLeadScoresByEvaluationMetric(platformId, evaluationMetricId);
  }
}

@Processor('lead')
export class UpdateLeadProcessor extends WorkerHost {
  constructor(private readonly leadService: LeadService) {
    super();
  }

  async process(job: Job): Promise<any> {
    const { platformId } = job.data;
    await this.leadService.batchUpdateLeadType(platformId);
  }
}

@Processor(QUEUE_NAME.UPDATE_LEAD_ACNE_LEVEL)
export class UpdateLeadAcneLevelProcessor extends WorkerHost {
  constructor(private readonly leadService: LeadService) {
    super();
  }

  async process(job: Job): Promise<any> {
    const {
      platformId,
      acneLocationId,
      lesionId,
      acneLevelId,
    } = job.data;

    if (platformId && acneLocationId) {
      await this.leadService.batchUpdateLeadsByAcneLocation(platformId, acneLocationId);
    }

    if (platformId && lesionId) {
      await this.leadService.batchUpdateLeadsByLesion(platformId, lesionId);
    }

    if (platformId && acneLevelId) {
      await this.leadService.batchUpdateAcneLevel(platformId);
    }
  }
}
