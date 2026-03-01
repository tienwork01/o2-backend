import { Module } from '@nestjs/common';
import { PrismaModule } from '@n-database/prisma/prisma.module';
import { SharedServiceModule } from '@n-modules/shared-service/shared.module';
import { ReportConsumablesController } from './report-consumables.controller';
import { ReportConsumablesService } from './report-consumables.service';
import { ReportConsumablesRepository } from './report-consumables.repository';

@Module({
  imports: [PrismaModule, SharedServiceModule],
  controllers: [ReportConsumablesController],
  providers: [ReportConsumablesService, ReportConsumablesRepository],
  exports: [ReportConsumablesService, ReportConsumablesRepository],
})
export class ReportConsumablesCostModule {}
