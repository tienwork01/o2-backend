/* eslint-disable no-console */
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { QUEUE_NAME } from '@n-constants';
import { EmailService } from './email.service';

@Processor(QUEUE_NAME.EMAIL)
export class EmailProcessor extends WorkerHost {
  constructor(
    private readonly emailService: EmailService,
  ) {
    super();
  }

  async process(job: Job): Promise<any> {
    await this.emailService.sendEmailInMobile(job.name, job.data);
  }
}
