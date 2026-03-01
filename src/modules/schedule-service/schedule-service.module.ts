import { Module } from '@nestjs/common';
import { CategoriesModule } from './categories/categories.module';
import { WorkSchedulesModule } from './work-schedules/work-schedules.module';
import { WorkShiftsModule } from './work-shifts/work-shifts.module';
import { AppointmentsModule } from './appointments/appointments.module';
import { ParticipantsModule } from './participants/participants.module';
import { StatusModule } from './status/status.module';
import { SettingsModule } from './settings/settings.module';
import { ScheduleServiceGrpcController } from './schedule-service-grpc.controller';
import { ProductServiceSettingsModule } from './product-service-settings/product-service-settings.module';
import { SlotSettingsModule } from './slot-settings/slot-settings.module';
import { MobileScheduleModule } from './mobile-schedule/mobile-schedule.module';

@Module({
  imports: [
    CategoriesModule,
    WorkSchedulesModule,
    WorkShiftsModule,
    AppointmentsModule,
    ParticipantsModule,
    StatusModule,
    SettingsModule,
    ProductServiceSettingsModule,
    SlotSettingsModule,
    MobileScheduleModule,
  ],
  providers: [],
  controllers: [ScheduleServiceGrpcController],
  exports: [],
})
export class ScheduleServiceModule { }
