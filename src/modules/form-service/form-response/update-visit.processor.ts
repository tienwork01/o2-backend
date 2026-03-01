import { Processor, WorkerHost } from '@nestjs/bullmq';
import { QUEUE_NAME } from '@n-constants/queue.constants';
import { Job } from 'bullmq';
import { FormResponseService } from './form-response.service';

@Processor(QUEUE_NAME.VISIT, {
  lockDuration: 120000,
})
export class UpdateVisitProcessor extends WorkerHost {
  constructor(private readonly formResponseService: FormResponseService) {
    super();
  }

  async process(job: Job): Promise<any> {
    const { platformId, referenceCode, formType } = job.data;
    await this.formResponseService.updateVisitIsCheckupFormFilled(platformId, referenceCode, formType);
  }
}
