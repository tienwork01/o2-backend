import { EventTrackerServiceModule } from '@n-modules/event-tracker-service/event-tracker-service.module';
import { Module } from '@nestjs/common';
import { CustomerSubscriber } from './customer.subscriber';

@Module({
  controllers: [CustomerSubscriber],
  imports: [EventTrackerServiceModule],
})
export class CustomerModule { }
