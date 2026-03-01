import { PrismaService } from '@n-database/prisma/prisma.service';
import { Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { grpcClientOptions } from 'grpc-client.options';
import { AvailableShiftsForAppointmentsRepository } from '../appointments/available-shifts-for-appointments/available-shifts-for-appointments.repository';
import { AvailableShiftsForAppointmentsService } from '../appointments/available-shifts-for-appointments/available-shifts-for-appointments.service';
import { CategoriesModule } from '../categories/categories.module';
import { ProductServiceSettingsRepository } from '../product-service-settings/product-service-settings.repository';
import { SettingsRepository } from '../settings/settings.repository';
import { WorkShiftsController } from './work-shifts.controller';
import { WorkShiftsRepository } from './work-shifts.repository';
import { WorkShiftsService } from './work-shifts.service';

@Module({
  imports: [
    CategoriesModule,
    ClientsModule.registerAsync([
      {
        name: 'AUTH_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('auth-services.proto') }),
        inject: [],
      },
    ]),
  ],
  providers: [
    PrismaService,
    WorkShiftsRepository,
    WorkShiftsService,
    AvailableShiftsForAppointmentsService,
    AvailableShiftsForAppointmentsRepository,
    ProductServiceSettingsRepository,
    SettingsRepository,
  ],
  controllers: [WorkShiftsController],
  exports: [WorkShiftsService, WorkShiftsRepository],
})
export class WorkShiftsModule {}
