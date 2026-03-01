import { InjectTokens } from '@n-constants/inject-token.constant';
import { EventTrackerServiceModule } from '@n-modules/event-tracker-service/event-tracker-service.module';
import { VisitModule } from '@n-modules/clinic-service/visits/visit.module';
import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { grpcClientOptions } from 'grpc-client.options';
import { QUEUE_NAME } from '../../../constants';
import { FormResponseController } from './form-response.controller';
import { FormResponseRepository } from './form-response.repository';
import { FormResponseService } from './form-response.service';
import { GenerateCheckupFormPdfService } from './generate-checkup-form-pdf.service';
import { UpdateVisitProcessor } from './update-visit.processor';
import { UpsertFormResponseProcessor } from './upsert-form-response.processor';
import { FormResponseSubscriber } from './form-response.subscriber';
import { FormResponseSseSubscriber } from './form-response-sse.subscriber';
import { SseConnectionService } from './sse-connection.service';
import { CategoryModule } from '../categories/categories.module';

@Module({
  controllers: [
    FormResponseController,
    FormResponseSubscriber,
    FormResponseSseSubscriber,
  ],
  providers: [
    FormResponseService,
    FormResponseRepository,
    ...(process.env.JOB_INSTANCE === 'true' || (process.env.JOB_FEATURE_FLAG && process.env.JOB_FEATURE_FLAG.split(',').includes('sync-form')) ? [
      UpdateVisitProcessor,
      UpsertFormResponseProcessor,
    ] : []),
    GenerateCheckupFormPdfService,
    SseConnectionService,
  ],
  imports: [
    CategoryModule,
    VisitModule,
    EventTrackerServiceModule,
    ClientsModule.registerAsync([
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
      {
        name: 'REPORT_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('report-services.proto') }),
        inject: [],
      },
      {
        name: 'ORDER_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('order-services.proto') }),
        inject: [],
      },
      {
        name: 'INTEGRATION_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('integration-services.proto') }),
        inject: [],
      },
      {
        name: 'CUSTOMER_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('customer-services.proto') }),
        inject: [],
      },
      {
        name: 'UPLOAD_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('upload-services.proto') }),
        inject: [],
      },
    ]),
    BullModule.registerQueue({
      name: QUEUE_NAME.VISIT,
      defaultJobOptions: {
        delay: 3000,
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
      name: QUEUE_NAME.UPSERT_FORM_RESPONSE,
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 1000,
        },
        removeOnComplete: {
          age: 3600,
          count: 1000,
        },
        removeOnFail: {
          age: 86400,
        },
      },
    }),
    ClientsModule.registerAsync({
      clients: [
        {
          name: InjectTokens.CLINIC_SERVICE,
          inject: [ConfigService],
          useFactory: async (configService: ConfigService) => ({
            transport: Transport.REDIS,
            options: {
              host: configService.get<string>('redis.host'),
              port: configService.get<number>('redis.port'),
              retryAttempts: 5,
              retryDelay: 1000,
            },
          }),
        },
      ],
    }),
  ],
  exports: [FormResponseService, FormResponseRepository, GenerateCheckupFormPdfService],
})
export class FormResponseModule { }
