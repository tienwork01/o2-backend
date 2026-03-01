import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { QUEUE_NAME } from '@n-constants/queue.constants';
import { FormResponseService } from './form-response/form-response.service';

@Processor(QUEUE_NAME.FORM)
export class FormProcessor extends WorkerHost {
  constructor(private readonly formResponseService: FormResponseService) {
    super();
  }

  async process(job: Job): Promise<any> {
    const { platformId, referenceCode } = job.data;
    await this.formResponseService.saveCheckupFormPdf(platformId, referenceCode);
  }
}
