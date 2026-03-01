import { QUEUE_NAME } from '@n-constants';
import { EventTrackerServiceModule } from '@n-modules/event-tracker-service/event-tracker-service.module';
import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { grpcClientOptions } from '../../grpc-client.options';
import { CategoryModule } from './categories/category.module';
import { CapacityHistoryOptionsModule } from './capacity-history-options/capacity-history-options.module';
import { CustomerReportsService } from './customer-reports.service';
import { ViewAllStaffGuard } from './guards/view-all-staff.guard';
import { InventoryModule } from './inventories/inventory.module';
import { ReportJobRepository } from './jobs/report-job.repository';
import { ReportJobService } from './jobs/report-job.service';
import { ReportManagementScriptRepository } from './jobs/report-management-script.repository';
import { ReportManagementProcessor } from './jobs/report-management.processor';
import { ReportJob } from './jobs/report.job';
import { ReportMonitor } from './jobs/report.monitor';
import { ReportRepositoryHelper } from './jobs/reports.repository.helper';
import { UpdateReportProcessor } from './jobs/update-report.processor';
import { VipService } from './jobs/vip-service.service';
import { ReportConsumablesCostModule } from './report-consumables-cost/report-consumables.module';
import { ReportConsumablesModule } from './report-consumables/report-consumables.module';
import { ReportExportController } from './report-export.controller';
import { ReportManagementModule } from './report-management/report-management.module';
import { ReportMetabaseModule } from './report-metabase/report-metabase.module';
import { ReportNurseModule } from './report-nurse/report-nurse.module';
import { ReportServiceGrpcController } from './report-service-grpc.controller';
import { ReportController } from './report.controller';
import { ReportsRepository } from './reports.repository';
import { ReportsService } from './reports.service';
import { VipConsultationModule } from './vip-consultations/vip-consultations.module';
import { VipTypeModule } from './vip-types/vip-types.module';

@Module({
  imports: [
    InventoryModule,
    CapacityHistoryOptionsModule,
    VipConsultationModule,
    CategoryModule,
    VipTypeModule,
    ReportManagementModule,
    ReportNurseModule,
    ReportMetabaseModule,
    ReportConsumablesModule,
    ReportConsumablesCostModule,
    ClientsModule.registerAsync([
      {
        name: 'AUTH_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('auth-services.proto') }),
        inject: [],
      },
      {
        name: 'WAREHOUSE_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('warehouse-services.proto') }),
        inject: [],
      },
    ]),
    BullModule.registerQueue({
      name: QUEUE_NAME.UPDATE_REPORT,
      defaultJobOptions: {
        delay: 30000,
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 60000,
        },
        removeOnComplete: true,
        removeOnFail: true,
      },
    }),
    EventTrackerServiceModule,
  ],
  controllers: [ReportController, ReportExportController, ReportServiceGrpcController],
  providers: [
    ReportsService,
    CustomerReportsService,
    ReportsRepository,
    ReportJob,
    ReportRepositoryHelper,
    VipService,
    ReportJobService,
    ReportJobRepository,
    ReportManagementScriptRepository,
    ViewAllStaffGuard,
    ...(process.env.JOB_INSTANCE === 'true' ? [ReportManagementProcessor, UpdateReportProcessor] : []),
    ReportMonitor,
  ],
  exports: [ReportsService, ReportsRepository, ReportJobService, ReportJobRepository, VipService],
})
export class ReportsServiceModule {
}
