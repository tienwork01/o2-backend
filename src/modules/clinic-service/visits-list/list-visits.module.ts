import { InjectTokens } from '@n-constants/inject-token.constant';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { grpcClientOptions } from 'grpc-client.options';
import { EventTrackerServiceModule } from '../../event-tracker-service/event-tracker-service.module';
import { CategoryModule } from '../categories/category.module';
import { VisitMovementModule } from '../visit-movements/visit-movement.module';
import { ClinicalInfoRepository } from './clinical-info/clinical-info.repository';
import { ClinicalInfoService } from './clinical-info/clinical-info.service';
import { CustomerStaffAssignmentRepository } from './customer-staff-assignments/customer-staff-assignment.repository';
import { CustomerStaffAssignmentService } from './customer-staff-assignments/customer-staff-assignment.service';
import { ListVisitsController } from './list-visits.controller';
import { ListVisitsRepository } from './list-visits.repository';
import { ListVisitsService } from './list-visits.service';
import { ListVisitSubscriber } from './list-visits.subscriber';
import { VisitCashierOrderRepository } from './order-cashier/visit-cashier-order.repository';
import { VisitCashierOrderService } from './order-cashier/visit-cashier-order.service';

@Module({
  imports: [
    CategoryModule,
    VisitMovementModule,
    ClientsModule.registerAsync([
      {
        name: 'ORDER_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('order-services.proto') }),
        inject: [],
      },
      {
        name: 'CUSTOMER_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('customer-services.proto') }),
        inject: [],
      },
    ]),
    EventTrackerServiceModule,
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
  controllers: [ListVisitsController, ListVisitSubscriber],
  providers: [
    ListVisitsService,
    ListVisitsRepository,
    VisitCashierOrderService,
    VisitCashierOrderRepository,
    CustomerStaffAssignmentService,
    CustomerStaffAssignmentRepository,
    ClinicalInfoService,
    ClinicalInfoRepository,
  ],
  exports: [
    ListVisitsService,
    ListVisitsRepository,
    VisitCashierOrderService,
    VisitCashierOrderRepository,
    CustomerStaffAssignmentService,
    CustomerStaffAssignmentRepository,
    ClinicalInfoService,
    ClinicalInfoRepository,
  ],
})
export class ListVisitsModule { }
