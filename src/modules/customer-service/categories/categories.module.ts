import { EventTrackerServiceModule } from '@n-modules/event-tracker-service/event-tracker-service.module';
import { Module } from '@nestjs/common';
import { CategoriesRepository } from './categories.repository';
import { CategoriesSubscriber } from './categories.subscriber';

@Module({
  controllers: [CategoriesSubscriber],
  providers: [CategoriesRepository],
  imports: [EventTrackerServiceModule],
  exports: [CategoriesRepository],
})
export class CategoriesModule { }
