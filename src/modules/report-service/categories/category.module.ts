import { Module } from '@nestjs/common';
import { CategoryRepository } from './category.repository';
import { CategorySubscriber } from './category.subscriber';

@Module({
  controllers: [CategorySubscriber],
  providers: [CategoryRepository],
  imports: [],
  exports: [CategoryRepository],
})
export class CategoryModule { }
