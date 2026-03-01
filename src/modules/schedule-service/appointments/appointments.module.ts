import { Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { grpcClientOptions } from 'grpc-client.options';
import { CategoriesModule } from '../categories/categories.module';
import { ParticipantsRepository } from '../participants/participants.repository';
import { ProductServiceSettingsModule } from '../product-service-settings/product-service-settings.module';
import { SettingsRepository } from '../settings/settings.repository';
import { SlotSettingsModule } from '../slot-settings/slot-settings.module';
import { StatusModule } from '../status/status.module';
import { WorkSchedulesModule } from '../work-schedules/work-schedules.module';
import { WorkSchedulesRepository } from '../work-schedules/work-schedules.repository';
import { WorkShiftsModule } from '../work-shifts/work-shifts.module';
import { AppointmentsJobController } from './appointment-bot/appointments-job.controller';
import { AppointmentsJobService } from './appointment-bot/appointments-job.service';
import { AppointmentsController } from './appointments.controller';
import { AppointmentsRepository } from './appointments.repository';
import { AppointmentsService } from './appointments.service';
import { AvailableShiftsForAppointmentsRepository } from './available-shifts-for-appointments/available-shifts-for-appointments.repository';
import { AvailableShiftsForAppointmentsService } from './available-shifts-for-appointments/available-shifts-for-appointments.service';
import { CreateAppointmentsService } from './create-appointments.service';
import { ListAppointmentsService } from './list-appointments.service';
import { UpdateAppointmentsService } from './update-appointments.service';

@Module({
  imports: [
    StatusModule,
    CategoriesModule,
    ProductServiceSettingsModule,
    WorkSchedulesModule,
    WorkShiftsModule,
    SlotSettingsModule,
    ClientsModule.registerAsync([
      {
        name: 'CUSTOMER_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('customer-services.proto') }),
        inject: [],
      },
      {
        name: 'CLINIC_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('clinic-services.proto') }),
        inject: [],
      },
      {
        name: 'AUTH_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('auth-services.proto') }),
        inject: [],
      },
      {
        name: 'NOTIFICATION_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('notification-services.proto') }),
        inject: [],
      },
      {
        name: 'CATEGORY_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('category-services.proto') }),
        inject: [],
      },
    ]),
  ],
  controllers: [AppointmentsController, AppointmentsJobController],
  providers: [
    AppointmentsService,
    ListAppointmentsService,
    AppointmentsRepository,
    ParticipantsRepository,
    WorkSchedulesRepository,
    SettingsRepository,
    CreateAppointmentsService,
    UpdateAppointmentsService,
    AvailableShiftsForAppointmentsService,
    AvailableShiftsForAppointmentsRepository,
    AppointmentsJobService,
  ],
  exports: [
    AppointmentsService,
    AppointmentsRepository,
    CreateAppointmentsService,
    UpdateAppointmentsService,
  ],
})
export class AppointmentsModule {}
