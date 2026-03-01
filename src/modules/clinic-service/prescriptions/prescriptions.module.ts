import { InjectTokens } from '@n-constants/inject-token.constant';
import { PermissionGuard } from '@n-guards/permission.guard';
import { EventTrackerServiceModule } from '@n-modules/event-tracker-service/event-tracker-service.module';
import { forwardRef, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { grpcClientOptions } from 'grpc-client.options';
import { CategoryModule } from '../categories/category.module';
import { VisitMovementModule } from '../visit-movements/visit-movement.module';
import { PrescriptionsController } from './prescriptions.controller';
import { PrescriptionsRepository } from './prescriptions.repository';
import { PrescriptionsService } from './prescriptions.service';
// eslint-disable-next-line import/no-cycle
import { VisitModule } from '../visits/visit.module';
// eslint-disable-next-line import/no-cycle
import { ServiceWalletModule } from '../service-wallets/service-wallet.module';

@Module({
  imports: [
    CategoryModule,
    forwardRef(() => VisitModule),
    VisitMovementModule,
    EventTrackerServiceModule,
    forwardRef(() => ServiceWalletModule),
    ClientsModule.registerAsync([
      {
        name: 'PRODUCT_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('product-services.proto') }),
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
        name: 'WAREHOUSE_SERVICE_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('warehouse-services.proto') }),
        inject: [],
      },
      {
        name: 'INTEGRATION_SERVICE_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('integration-services.proto') }),
        inject: [],
      },
    ]),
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
  controllers: [PrescriptionsController],
  providers: [PrescriptionsService, PrescriptionsRepository, PermissionGuard],
  exports: [PrescriptionsService, PrescriptionsRepository],
})
export class PrescriptionsModule { }
