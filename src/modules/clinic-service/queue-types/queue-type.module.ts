import { Module } from '@nestjs/common';
import { CategoryModule } from '../categories/category.module';
import { QueueTypeController } from './queue-type.controller';
import { QueueTypeRepository } from './queue-type.repository';
import { QueueTypeService } from './queue-type.service';

@Module({
  imports: [CategoryModule],
  controllers: [QueueTypeController],
  providers: [QueueTypeService, QueueTypeRepository],
  exports: [QueueTypeService, QueueTypeRepository],
})
export class QueueTypeModule { }
