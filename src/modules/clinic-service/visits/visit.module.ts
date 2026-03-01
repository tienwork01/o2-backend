import { InjectTokens } from '@n-constants/inject-token.constant';
import { Module, forwardRef } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { grpcClientOptions } from '../../../grpc-client.options';
import { CategoryModule } from '../categories/category.module';
import { QueueModule } from '../queues/queue.module';
import { VisitController } from './visit.controller';
import { VisitRepository } from './visit.repository';
import { VisitService } from './visit.service';
// eslint-disable-next-line import/no-cycle
import { VisitedImageModule } from '../images/image.module';
import { SocketConnectionModule } from '../socket-connections/socket-connection.module';
import { CustomerSocketModule } from '../customer-socket/customer-socket.module';
import { VisitMovementModule } from '../visit-movements/visit-movement.module';
// eslint-disable-next-line import/no-cycle
import { PrescriptionsModule } from '../prescriptions/prescriptions.module';
import { TestImageModule } from '../test-images/image.module';
// eslint-disable-next-line import/no-cycle
import { ClinicFormResponseModule } from '../form-response/form-response.module';
import { ClinicServiceComplaintModule } from '../complaints/complaint.module';

@Module({
  imports: [
    CategoryModule,
    QueueModule,
    forwardRef(() => SocketConnectionModule),
    CustomerSocketModule,
    VisitMovementModule,
    VisitedImageModule,
    forwardRef(() => PrescriptionsModule),
    TestImageModule,
    forwardRef(() => ClinicFormResponseModule),
    ClinicServiceComplaintModule,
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
      {
        name: 'SCHEDULE_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('schedule-services.proto') }),
        inject: [],
      },
      {
        name: 'FORM_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('form-services.proto') }),
        inject: [],
      },
      {
        name: 'AUTH_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('auth-services.proto') }),
        inject: [],
      },
      {
        name: 'PRODUCT_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('product-services.proto') }),
        inject: [],
      },
      {
        name: 'COMPLAINT_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('complaint-services.proto') }),
        inject: [],
      },
      {
        name: 'CATEGORY_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('category-services.proto') }),
        inject: [],
      },
      {
        name: 'REPORT_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('report-services.proto') }),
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
  controllers: [VisitController],
  providers: [VisitService, VisitRepository],
  exports: [VisitService, VisitRepository],
})
export class VisitModule { }
