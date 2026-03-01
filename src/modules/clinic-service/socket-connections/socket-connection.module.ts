import { JwtOptions } from '@n-configs/module-configs';
import { EventTrackerServiceModule } from '@n-modules/event-tracker-service/event-tracker-service.module';
import { Module, forwardRef } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { QueueStaffModule } from '../queue-staffs/queue-staff.module';
import { QueueModule } from '../queues/queue.module';
import { VisitMovementModule } from '../visit-movements/visit-movement.module';
import { SocketConnectionGateway } from './socket-connection.gateway';
import { SocketConnectionRepository } from './socket-connection.repository';
import { SocketConnectionService } from './socket-connection.service';
// eslint-disable-next-line import/no-cycle
import { VisitModule } from '../visits/visit.module';

@Module({
  imports: [
    QueueStaffModule,
    JwtModule.registerAsync(JwtOptions),
    forwardRef(() => VisitModule),
    VisitMovementModule,
    QueueModule,
    EventTrackerServiceModule,
  ],
  providers: [
    SocketConnectionRepository,
    SocketConnectionGateway,
    SocketConnectionService,
  ],
  exports: [SocketConnectionRepository, SocketConnectionService, SocketConnectionGateway],
})
export class SocketConnectionModule { }
