import { Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { grpcClientOptions } from 'grpc-client.options';
import { VipConsultationController } from './vip-consultations.controller';
import { VipConsultationRepository } from './vip-consultations.repository';
import { VipConsultationService } from './vip-consultations.service';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: 'CUSTOMER_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('customer-services.proto') }),
        inject: [],
      },
    ]),
  ],
  controllers: [VipConsultationController],
  providers: [VipConsultationService, VipConsultationRepository],
  exports: [VipConsultationRepository],
})
export class VipConsultationModule { }
