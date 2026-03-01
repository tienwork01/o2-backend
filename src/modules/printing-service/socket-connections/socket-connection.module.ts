import { JwtOptions } from '@n-configs/module-configs';
import { EventTrackerServiceModule } from '@n-modules/event-tracker-service/event-tracker-service.module';
import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PrintingService } from '../printing.service';
import { SocketConnectionGateway } from './socket-connection.gateway';

@Module({
  imports: [
    JwtModule.registerAsync(JwtOptions),
    EventTrackerServiceModule,
  ],
  providers: [
    SocketConnectionGateway,
    PrintingService,
  ],
  exports: [SocketConnectionGateway],
})
export class SocketConnectionModule { }
