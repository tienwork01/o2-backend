import { EventTrackerServiceModule } from '@n-modules/event-tracker-service/event-tracker-service.module';
import { Module } from '@nestjs/common';
import { CategoryRepository } from './categories.repository';
import { CategoriesSubscriber } from './categories.subscriber';

@Module({
  controllers: [CategoriesSubscriber],
  providers: [CategoryRepository],
  imports: [EventTrackerServiceModule],
  exports: [CategoryRepository],
})
export class CategoryModule { }
