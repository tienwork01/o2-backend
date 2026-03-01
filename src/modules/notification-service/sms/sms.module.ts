import { QUEUE_NAME } from '@n-constants/queue.constants';
import { BullModule } from '@nestjs/bullmq';
import { forwardRef, Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { grpcClientOptions } from 'grpc-client.options';
import { NotificationTemplateModule } from '../notification-templates/notification-template.module';
import { NotificationModule } from '../notifications/notification.module';
import { SMSProcessor } from './sms.processor';
import { SmsService } from './sms.service';

@Module({
  imports: [
    forwardRef(() => NotificationModule),
    NotificationTemplateModule,
    ClientsModule.registerAsync([
      {
        name: 'CUSTOMER_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('customer-services.proto') }),
        inject: [],
      },
    ]),
    BullModule.registerQueue(
      {
        name: QUEUE_NAME.SMS,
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
    SmsService,
    ...(process.env.PROCESSOR_INSTANCE === 'true' ? [SMSProcessor] : []),
  ],
  exports: [SmsService],
})
export class SmsModule { }

