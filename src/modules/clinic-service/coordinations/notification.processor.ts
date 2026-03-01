import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { CoordinationService } from './coordination.service';

@Processor('notification')
export class NotificationProcessor extends WorkerHost {
  constructor(private readonly coordinationService: CoordinationService) {
    super();
  }

  async process(job: Job): Promise<any> {
    const { user, data } = job.data;
    await this.coordinationService.createSMSNotification(user, data);
  }
}
