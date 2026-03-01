import { QUEUE_NAME } from '@n-constants';
import { HttpModule } from '@nestjs/axios';
import { BullModule } from '@nestjs/bullmq';
import { forwardRef, Logger, Module, OnModuleInit } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
// eslint-disable-next-line import/no-cycle
import { NotificationModule } from '../notifications/notification.module';
import { ZaloController } from './zalo.controller';
import { ZaloProcessor } from './zalo.processor';
import { ZaloRepository } from './zalo.repository';
import { ZaloScheduler } from './zalo.scheduler';
import { ZaloService } from './zalo.service';
// Factory pattern implementations
import { ZaloFnsSenderFactory } from './factories/zalo-fns-sender.factory';
import { OtpFnsSender } from './factories/otp-fns-sender';
import { CareFnsSender } from './factories/care-fns-sender';
import { OtpDirectSender } from './factories/otp-direct-sender';
import { CareDirectSender } from './factories/care-direct-sender';
import { ZaloTemplateBuilderService } from './services/zalo-template-builder.service';

@Module({
  imports: [
    ConfigModule,
    forwardRef(() => NotificationModule),
    BullModule.registerQueue(
      {
        name: QUEUE_NAME.ZALO,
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
    HttpModule,
  ],
  providers: [
    ZaloService,
    ZaloRepository,
    // Factory pattern - FNS senders (always register, factory will choose based on mode)
    OtpFnsSender,
    CareFnsSender,
    // Factory pattern - Direct API senders (always register, factory will choose based on mode)
    OtpDirectSender,
    CareDirectSender,
    ZaloFnsSenderFactory,
    // Template builder
    ZaloTemplateBuilderService,
    // Processors
    ...(process.env.PROCESSOR_INSTANCE_ZALO === 'true' ? [ZaloProcessor] : []),
    // Scheduler only runs in Direct API mode (when FNS is disabled)
    ...(process.env.PROCESSOR_INSTANCE_ZALO === 'true' && process.env.ZALO_USE_FNS === 'false' ? [ZaloScheduler] : []),
  ],
  exports: [ZaloService],
  controllers: [ZaloController],
})
export class ZaloModule implements OnModuleInit {
  private readonly logger = new Logger('ZaloModule');

  onModuleInit() {
    const isProcessorEnabled = process.env.PROCESSOR_INSTANCE_ZALO === 'true';
    const isFnsMode = process.env.ZALO_USE_FNS !== 'false';
    const isSchedulerEnabled = isProcessorEnabled && !isFnsMode;

    if (isProcessorEnabled) {
      this.logger.log(`ZaloProcessor is ENABLED and will process jobs from queue: ${QUEUE_NAME.ZALO}`);
    } else {
      this.logger.warn(`ZaloProcessor is DISABLED. Set PROCESSOR_INSTANCE_ZALO=true to enable job processing`);
      this.logger.warn(`Jobs will be added to queue ${QUEUE_NAME.ZALO} but will not be processed until processor is enabled`);
    }

    if (isSchedulerEnabled) {
      this.logger.log('ZaloScheduler is ENABLED (Direct API mode - token expiry check will run daily at 8 AM)');
    } else if (isFnsMode) {
      this.logger.log('ZaloScheduler is DISABLED (FNS mode - no token management needed)');
    } else {
      this.logger.warn('ZaloScheduler is DISABLED. Set PROCESSOR_INSTANCE_ZALO=true and ZALO_USE_FNS=false to enable');
    }
  }
}
