import { Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { grpcClientOptions } from 'grpc-client.options';
import { CategoriesModule } from '../categories/categories.module';
import { MobileUsersGrpcController } from './auth-service-grpc.controller';
import { MobileUsersController } from './mobile-users.controller';
import { MobileUsersRepository } from './mobile-users.repository';
import { MobileUsersService } from './mobile-users.service';

@Module({
  imports: [
    CategoriesModule,
    ClientsModule.registerAsync([
      {
        name: 'CLINIC_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('clinic-services.proto') }),
        inject: [],
      },
    ]),
  ],
  providers: [MobileUsersService, MobileUsersRepository],
  controllers: [MobileUsersController, MobileUsersGrpcController],
  exports: [MobileUsersService],
})
export class MobileUsersModule {}
