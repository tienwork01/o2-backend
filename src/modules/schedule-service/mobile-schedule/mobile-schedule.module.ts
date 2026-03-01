import { Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { grpcClientOptions } from '../../../grpc-client.options';
import { AppointmentsModule } from '../appointments/appointments.module';
import { CategoriesModule } from '../categories/categories.module';
import { ProductServiceSettingsRepository } from '../product-service-settings/product-service-settings.repository';
import { MobileScheduleController } from './mobile-schedule.controller';
import { MobileScheduleRepository } from './mobile-schedule.repository';
import { MobileScheduleService } from './mobile-schedule.service';

@Module({
  imports: [
    CategoriesModule,
    AppointmentsModule,
    ClientsModule.registerAsync([
      {
        name: 'AUTH_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('auth-services.proto') }),
      },
      {
        name: 'CLINIC_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('clinic-services.proto') }),
      },
    ]),
  ],
  controllers: [MobileScheduleController],
  providers: [MobileScheduleService, MobileScheduleRepository, ProductServiceSettingsRepository],
})
export class MobileScheduleModule { }
