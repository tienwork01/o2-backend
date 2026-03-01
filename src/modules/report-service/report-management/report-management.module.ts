import { Module } from '@nestjs/common';
import { CategoryModule } from '../categories/category.module';
import { ReportManagementController } from './report-management.controller';
import { ManagementReportRepository } from './report-management.repository';
import { ManagementReportService } from './report-management.service';

@Module({
  imports: [CategoryModule],
  controllers: [ReportManagementController],
  providers: [ManagementReportService, ManagementReportRepository],
  exports: [ManagementReportService, ManagementReportRepository],
})
export class ReportManagementModule { }
