import { RedisOptions } from '@n-configs/module-configs';
import { CacheModule } from '@nestjs/cache-manager';
import { forwardRef, Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { grpcClientOptions } from '../../../grpc-client.options';
import { AssignedTitleModule } from '../assigned-titles/assigned-title.module';
import { CallResultModule } from '../call-results/call-result.module';
import { CategoryModule } from '../categories/category.module';
import { CallTaskController } from './call-task.controller';
import { CallTaskRepository } from './call-task.repository';
import { CallTaskService } from './call-task.service';
// eslint-disable-next-line import/no-cycle
import { CallLogModule } from '../call-logs/call-log.module';
import { CaresoftModule } from '../caresoft/caresoft.module';
import { ForceUpdateLogModule } from '../force-update-logs/force-update-log.module';
import { CallTaskScheduler } from './call-task.scheduler';
import { BullModule } from '@nestjs/bullmq';
import { CallTaskProcessor } from './call-task.processor';
import { QUEUE_NAME } from '@n-constants';

@Module({
  imports: [
    CategoryModule,
    AssignedTitleModule,
    CallResultModule,
    forwardRef(() => CallLogModule),
    CaresoftModule,
    ForceUpdateLogModule,
    CacheModule.registerAsync(RedisOptions),
    ClientsModule.registerAsync([
      {
        name: 'CUSTOMER_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('customer-services.proto') }),
        inject: [],
      },
      {
        name: 'CLINIC_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('clinic-services.proto') }),
        inject: [],
      },
      {
        name: 'AUTH_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('auth-services.proto') }),
        inject: [],
      },
    ]),
    BullModule.registerQueue({
      name: QUEUE_NAME.CREATE_CALL_TASK,
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 60000,
        },
        removeOnComplete: true,
        removeOnFail: false,
      },
    }),
  ],
  controllers: [CallTaskController],
  providers: [
    CallTaskService,
    CallTaskRepository,
    ...(process.env.CALL_TASK_SCHEDULER === 'true' ? [CallTaskScheduler, CallTaskProcessor] : []),
  ],
  exports: [CallTaskRepository],
})
export class CallTaskModule { }
