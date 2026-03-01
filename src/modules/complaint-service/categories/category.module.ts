import { EventTrackerServiceModule } from '@n-modules/event-tracker-service/event-tracker-service.module';
import { Module } from '@nestjs/common';
import { CategoryRepository } from './category.repository';
import { CategorySubscriber } from './category.subscriber';

@Module({
  controllers: [CategorySubscriber],
  providers: [CategoryRepository],
  imports: [EventTrackerServiceModule],
  exports: [CategoryRepository],
})
export class CategoryModule { }
