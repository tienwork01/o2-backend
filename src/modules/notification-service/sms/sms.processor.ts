import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { QUEUE_NAME } from '@n-constants/queue.constants';
import { SmsService } from './sms.service';

@Processor(QUEUE_NAME.SMS)
export class SMSProcessor extends WorkerHost {
  constructor(private readonly smsService: SmsService) {
    super();
  }

  async process(job: Job): Promise<any> {
    const { phone, message, notificationId } = job.data;
    await this.smsService.sendSMS(phone, message, notificationId);
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
}

