import { QUEUE_NAME } from '@n-constants';
import { InjectTokens } from '@n-constants/inject-token.constant';
import { EventTrackerServiceModule } from '@n-modules/event-tracker-service/event-tracker-service.module';
import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { grpcClientOptions } from '../../../grpc-client.options';
import { TierModule } from '../../product-service/tiers/tiers.module';
import { AutocompleteOptionModule } from '../autocomplete-options/autocomplete-option.module';
import { CategoriesModule } from '../categories/categories.module';
import { GuardianModule } from '../guardians/guardian.module';
import { NotificationPreferenceModule } from '../notification-preferences/notification-preference.module';
import { StaffAssignmentModule } from '../staff-assignments/staff-assignment.module';
import { TiersModule } from '../tiers/tiers.module';
import { TiersRepository } from '../tiers/tiers.repository';
import { CustomerRepository } from './customer.repository';
import { CustomersController } from './customers.controller';
import { CustomersService } from './customers.service';

@Module({
  imports: [
    TiersModule,
    CategoriesModule,
    AutocompleteOptionModule,
    NotificationPreferenceModule,
    StaffAssignmentModule,
    TierModule,
    EventTrackerServiceModule,
    GuardianModule,
    ClientsModule.registerAsync([
      {
        name: 'AUTH_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('auth-services.proto') }),
        inject: [],
      },
      {
        name: 'CLINIC_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('clinic-services.proto') }),
        inject: [],
      },
      {
        name: 'REPORT_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('report-services.proto') }),
        inject: [],
      },
      {
        name: 'INTEGRATION_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('integration-services.proto') }),
        inject: [],
      },
    ]),
    ClientsModule.registerAsync({
      clients: [
        {
          name: InjectTokens.CUSTOMER_SERVICE_PUBLISHER,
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
    BullModule.registerQueue({
      name: QUEUE_NAME.REPORT_MANAGEMENT_JOB,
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
    CustomersService,
    CustomerRepository,
    TiersRepository,
  ],
  controllers: [CustomersController],
  exports: [CustomersService, CustomerRepository],
})
export class CustomersModule { }
