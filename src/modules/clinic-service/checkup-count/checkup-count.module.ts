import { Module } from '@nestjs/common';
import { CategoryModule } from '../categories/category.module';
import { CheckupCountController } from './checkup-count.controller';
import { CheckupCountRepository } from './checkup-count.repository';
import { CheckupCountService } from './checkup-count.service';

@Module({
  imports: [CategoryModule],
  controllers: [CheckupCountController],
  providers: [CheckupCountService, CheckupCountRepository],
  exports: [CheckupCountService, CheckupCountRepository],
})
export class CheckupCountModule { }
