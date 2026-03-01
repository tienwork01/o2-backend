import { InjectTokens } from '@n-constants/inject-token.constant';
import { QUEUE_NAME } from '@n-constants/queue.constants';
import { EventTrackerServiceModule } from '@n-modules/event-tracker-service/event-tracker-service.module';
import { BullModule } from '@nestjs/bullmq';
import { Module, forwardRef } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { grpcClientOptions } from '../../../grpc-client.options';
import { FormResponseController } from './form-response.controller';
import { FormResponseRepository } from './form-response.repository';
import { FormResponseService } from './form-response.service';
import { FormResponseSubscriber } from './form-response.subscriber';
// eslint-disable-next-line import/no-cycle
import { VisitModule } from '../visits/visit.module';

@Module({
  controllers: [FormResponseController, FormResponseSubscriber],
  providers: [FormResponseService, FormResponseRepository],
  imports: [
    forwardRef(() => VisitModule),
    EventTrackerServiceModule,
    ClientsModule.registerAsync([
      {
        name: 'CUSTOMER_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('customer-services.proto') }),
        inject: [],
      },
      {
        name: 'FORM_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('form-services.proto') }),
        inject: [],
      },
    ]),
    ClientsModule.registerAsync([
      {
        name: InjectTokens.FORM_SERVICE,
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
    ]),
    BullModule.registerQueue({
      name: QUEUE_NAME.UPSERT_FORM_RESPONSE,
    }),
  ],
  exports: [FormResponseService, FormResponseRepository],
})
export class ClinicFormResponseModule { }
