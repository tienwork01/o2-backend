import { Module } from '@nestjs/common';
import { CategoryModule } from '../../clinic-service/categories/category.module';
import { CategoryRepository } from '../../clinic-service/categories/category.repository';
import { ReportNurseController } from './report-nurse.controller';
import { ReportNurseService } from './report-nurse.service';

@Module({
  imports: [
    CategoryModule,
  ],
  controllers: [ReportNurseController],
  providers: [ReportNurseService, CategoryRepository],
  exports: [ReportNurseService],
})
export class ReportNurseModule { }
