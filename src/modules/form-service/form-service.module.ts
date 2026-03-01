import { QUEUE_NAME } from '@n-constants/queue.constants';
import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { DoctorAdviceModule } from './doctor-advice/doctor-advice.module';
import { FieldModule } from './field/field.module';
import { FormProcessor } from './form-response.processor';
import { FormResponseModule } from './form-response/form-response.module';
import { FormServiceGrpcController } from './form-service-grpc.controller';
import { CategoryModule } from './categories/categories.module';
@Module({
  imports: [
    FormResponseModule,
    DoctorAdviceModule,
    FieldModule,
    CategoryModule,
    BullModule.registerQueue({
      name: QUEUE_NAME.FORM,
      defaultJobOptions: {
        delay: 3000,
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 60000,
        },
        removeOnComplete: true,
        removeOnFail: true,
      },
    }),
  ],
  providers: [
    ...(process.env.JOB_INSTANCE === 'true' ? [FormProcessor] : []),
  ],
  controllers: [
    FormServiceGrpcController,
  ],
  exports: [],
})
export class FormServiceModule { }
