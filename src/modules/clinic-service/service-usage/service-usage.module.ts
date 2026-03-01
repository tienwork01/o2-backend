import { Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { grpcClientOptions } from '../../../grpc-client.options';
import { ServiceWalletModule } from '../service-wallets/service-wallet.module';
import { ServiceUsageController } from './service-usage.controller';
import { ServiceUsageRepository } from './service-usage.repository';
import { ServiceUsageService } from './service-usage.service';

@Module({
  imports: [
    ServiceWalletModule,
    ClientsModule.registerAsync([
      {
        name: 'REPORT_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('report-services.proto') }),
        inject: [],
      },
    ]),
  ],
  controllers: [ServiceUsageController],
  providers: [
    ServiceUsageService,
    ServiceUsageRepository,
  ],
  exports: [ServiceUsageRepository],
})
export class ServiceUsageModule { }
