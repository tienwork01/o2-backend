import { forwardRef, Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { grpcClientOptions } from 'grpc-client.options';
import { ServiceWalletController } from './service-wallet.controller';
import { ServiceWalletRepository } from './service-wallet.repository';
import { ServiceWalletService } from './service-wallet.service';
// eslint-disable-next-line import/no-cycle
import { PrescriptionsModule } from '../prescriptions/prescriptions.module';

@Module({
  imports: [
    forwardRef(() => PrescriptionsModule),
    ClientsModule.registerAsync([
      {
        name: 'ORDER_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('order-services.proto') }),
        inject: [],
      },
    ]),
  ],
  controllers: [ServiceWalletController],
  providers: [ServiceWalletService, ServiceWalletRepository],
  exports: [ServiceWalletService, ServiceWalletRepository],
})
export class ServiceWalletModule { }
