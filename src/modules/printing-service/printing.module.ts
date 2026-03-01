import { EventTrackerServiceModule } from '@n-modules/event-tracker-service/event-tracker-service.module';
import { Module } from '@nestjs/common';
import { PrintingController } from './printing.controller';
import { PrintingRepository } from './printing.repository';
import { PrintingService } from './printing.service';
import { SocketConnectionGateway } from './socket-connections/socket-connection.gateway';

@Module({
  controllers: [PrintingController],
  providers: [PrintingService, PrintingRepository, SocketConnectionGateway],
  imports: [EventTrackerServiceModule],
  exports: [PrintingRepository],
})
export class PrintingServiceModule { }
