import { JwtOptions } from '@n-configs/module-configs';
import { QUEUE_NAME } from '@n-constants';
import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ClientsModule } from '@nestjs/microservices';
import { grpcClientOptions } from '../../../grpc-client.options';
import { CategoryModule } from '../categories/category.module';
import { ClinicServiceComplaintModule } from '../complaints/complaint.module';
import { NoteModule } from '../notes/notes.module';
import { QueueTypeModule } from '../queue-types/queue-type.module';
import { QueueModule } from '../queues/queue.module';
import { SocketConnectionModule } from '../socket-connections/socket-connection.module';
import { VisitMovementModule } from '../visit-movements/visit-movement.module';
import { VisitModule } from '../visits/visit.module';
import { CoordinationController } from './coordination.controller';
import { CoordinationService } from './coordination.service';
import { NotificationProcessor } from './notification.processor';

@Module({
  imports: [
    JwtModule.registerAsync(JwtOptions),
    CategoryModule,
    QueueTypeModule,
    QueueModule,
    VisitMovementModule,
    VisitModule,
    SocketConnectionModule,
    NoteModule,
    ClinicServiceComplaintModule,
    ClientsModule.registerAsync([
      {
        name: 'FORM_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('form-services.proto') }),
        inject: [],
      },
      {
        name: 'NOTIFICATION_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('notification-services.proto') }),
        inject: [],
      },
      {
        name: 'SCHEDULE_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('schedule-services.proto') }),
        inject: [],
      },
      {
        name: 'CUSTOMER_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('customer-services.proto') }),
        inject: [],
      },
      {
        name: 'INTEGRATION_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('integration-services.proto') }),
        inject: [],
      },
      {
        name: 'COMPLAINT_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('complaint-services.proto') }),
        inject: [],
      },
    ]),
    BullModule.registerQueue({
      name: QUEUE_NAME.NOTIFICATION,
      defaultJobOptions: {
        delay: 1000,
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
  controllers: [CoordinationController],
  providers: [
    CoordinationService,
    // NotificationProcessor,
    ...(process.env.PROCESSOR_INSTANCE === 'true' ? [NotificationProcessor] : []),
  ],
  exports: [CoordinationService],
})
export class CoordinationModule { }
