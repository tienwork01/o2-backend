import { PrismaService } from '@n-database/prisma/prisma.service';
import { Module } from '@nestjs/common';
import { CategoriesModule } from '../categories/categories.module';
import { WorkShiftsModule } from '../work-shifts/work-shifts.module';
import { SlotSettingsController } from './slot-settings.controller';
import { SlotSettingsRepository } from './slot-settings.repository';
import { SlotSettingsService } from './slot-settings.service';

@Module({
  imports: [WorkShiftsModule, CategoriesModule],
  providers: [PrismaService, SlotSettingsRepository, SlotSettingsService],
  controllers: [SlotSettingsController],
  exports: [SlotSettingsService, SlotSettingsRepository],
})
export class SlotSettingsModule { }
