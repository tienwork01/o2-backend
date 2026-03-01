import { JwtOptions } from '@n-configs/module-configs';
import { EventTrackerServiceModule } from '@n-modules/event-tracker-service/event-tracker-service.module';
import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { CustomerSocketGateway } from './customer-socket.gateway';
import { CustomerSocketService } from './customer-socket.service';

@Module({
  imports: [
    JwtModule.registerAsync(JwtOptions),
    EventTrackerServiceModule,
  ],
  providers: [
    CustomerSocketGateway,
    CustomerSocketService,
  ],
  exports: [CustomerSocketService],
})
export class CustomerSocketModule {}
