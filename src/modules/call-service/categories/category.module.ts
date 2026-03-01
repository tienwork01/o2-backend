import { EventTrackerServiceModule } from '@n-modules/event-tracker-service/event-tracker-service.module';
import { Module } from '@nestjs/common';
import { CategoryRepository } from './category.repository';
import { CategoriesSubscriber } from './category.subscriber';

@Module({
  imports: [EventTrackerServiceModule],
  controllers: [CategoriesSubscriber],
  providers: [CategoryRepository],
  exports: [CategoryRepository],
})
export class CategoryModule { }
