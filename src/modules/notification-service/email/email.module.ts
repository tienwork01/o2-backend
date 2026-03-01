import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { BullModule } from '@nestjs/bullmq';
import { QUEUE_NAME } from '@n-constants';
import { EmailService } from './email.service';
import { EmailProcessor } from './email.processor';

@Module({
  imports: [
    ConfigModule,
    BullModule.registerQueue(
      {
        name: QUEUE_NAME.EMAIL,
        defaultJobOptions: {
          delay: 5000,
          attempts: 3,
          backoff: {
            type: 'exponential',
            delay: 1000,
          },
          removeOnComplete: true,
          removeOnFail: true,
        },
      },
    ),
  ],
  providers: [
    EmailService,
    ...(process.env.PROCESSOR_INSTANCE_GMAIL === 'true' ? [EmailProcessor] : []),
  ],
  exports: [EmailService],
})
export class EmailModule { }
