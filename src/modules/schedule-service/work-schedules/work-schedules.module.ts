import { UsersModule } from '@n-modules/auth-service/users/users.module';
import { Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { grpcClientOptions } from '../../../grpc-client.options';
import { CategoriesModule } from '../categories/categories.module';
import { CategoriesRepository } from '../categories/categories.repository';
import { ProductServiceSettingsModule } from '../product-service-settings/product-service-settings.module';
import { WorkShiftsModule } from '../work-shifts/work-shifts.module';
import { WorkShiftsRepository } from '../work-shifts/work-shifts.repository';
import { WorkSchedulesController } from './work-schedules.controller';
import { WorkSchedulesRepository } from './work-schedules.repository';
import { WorkSchedulesService } from './work-schedules.service';

@Module({
  controllers: [WorkSchedulesController],
  providers: [WorkSchedulesService, WorkSchedulesRepository, CategoriesRepository, WorkShiftsRepository],
  imports: [
    CategoriesModule,
    WorkShiftsModule,
    UsersModule,
    ProductServiceSettingsModule,
    ClientsModule.registerAsync([
      {
        name: 'AUTH_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('auth-services.proto') }),
        inject: [],
      },
    ]),
  ],
  exports: [WorkSchedulesService, WorkSchedulesRepository],
})
export class WorkSchedulesModule { }
