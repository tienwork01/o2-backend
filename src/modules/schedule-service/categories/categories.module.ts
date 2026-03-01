import { EventTrackerServiceModule } from '@n-modules/event-tracker-service/event-tracker-service.module';
import { Module } from '@nestjs/common';
import { CategoriesRepository } from './categories.repository';
import { CategoriesServices } from './categories.service';
import { CategoriesSubscriber } from './categories.subscriber';

@Module({
  controllers: [CategoriesSubscriber],
  providers: [CategoriesServices, CategoriesRepository],
  imports: [EventTrackerServiceModule],
  exports: [CategoriesServices, CategoriesRepository],
})
export class CategoriesModule {}
