import {
  RedisOptions,
} from '@n-configs/module-configs';
import { HttpModule } from '@nestjs/axios';
import { BullModule } from '@nestjs/bullmq';
import { CacheModule } from '@nestjs/cache-manager';
import { forwardRef, Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { CaresoftController } from './caresoft.controller';
import { CaresoftService } from './caresoft.service';
import { ForceUpdateCaresoftProcessor } from './force-update-caresoft.processor';
import { UpdateRecordCaresoftProcessor } from './update-record-caresoft.processor';
// eslint-disable-next-line import/no-cycle
import { QUEUE_NAME } from '@n-constants';
import { CallLogModule } from '../call-logs/call-log.module';
import { ForceUpdateLogModule } from '../force-update-logs/force-update-log.module';

@Module({
  imports: [
    forwardRef(() => CallLogModule),
    JwtModule.registerAsync({
      global: false,
      useFactory: async () => ({
        secret: process.env.CARESOFT_API_VOICE_ACCESS_TOKEN,
        // signOptions: { expiresIn: process.env.CARESOFT_EXPIRATION_TIME },
      }),
    }),
    HttpModule,
    ForceUpdateLogModule,
    CacheModule.registerAsync(RedisOptions),
    BullModule.registerQueue({
      name: QUEUE_NAME.FORCE_UPDATE_CARESOFT,
      defaultJobOptions: {
        delay: 30000,
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 1000,
        },
        removeOnComplete: true,
        removeOnFail: true,
      },
    }),
    BullModule.registerQueue({
      name: QUEUE_NAME.UPDATE_RECORD_CARESOFT,
      defaultJobOptions: {
        delay: 30000,
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 1000,
        },
        removeOnComplete: true,
        removeOnFail: true,
      },
    }),
  ],
  providers: [
    CaresoftService,
    ...(process.env.JOB_INSTANCE === 'true' ? [
      ForceUpdateCaresoftProcessor,
      UpdateRecordCaresoftProcessor,
    ] : []),
  ],
  exports: [CaresoftService],
  controllers: [CaresoftController],
})
export class CaresoftModule { }
