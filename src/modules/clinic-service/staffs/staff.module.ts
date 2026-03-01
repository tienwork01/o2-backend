import { EventTrackerServiceModule } from '@n-modules/event-tracker-service/event-tracker-service.module';
import { Module } from '@nestjs/common';
import { StaffSubscriber } from './staff.subscriber';

@Module({
  controllers: [StaffSubscriber],
  imports: [EventTrackerServiceModule],
})
export class StaffModule { }
