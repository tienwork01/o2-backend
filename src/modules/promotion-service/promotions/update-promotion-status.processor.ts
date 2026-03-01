import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { PromotionService } from './promotion.service';

@Processor('promotion')
export class UpdatePromotionStatus extends WorkerHost {
  constructor(private readonly promotionService: PromotionService) {
    super();
  }

  async process(job: Job): Promise<any> {
    const { platformId, promotionId, status } = job.data;
    await this.promotionService.updatePromotionStatus(platformId, promotionId, status);
  }
}
