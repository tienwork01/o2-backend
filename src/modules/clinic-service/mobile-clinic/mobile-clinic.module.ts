import { Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { grpcClientOptions } from 'grpc-client.options';
import { VisitModule } from '../visits/visit.module';
import { MobileClinicController } from './mobile-clinic.controller';
import { MobileClinicRepository } from './mobile-clinic.repositorty';
import { MobileClinicService } from './mobile-clinic.service';
import { QueueModule } from '../queues/queue.module';
import { ConsultationPreventionFormModule } from '../consultation-prevention-form/consultation-prevention-form.module';

@Module({
  imports: [
    VisitModule,
    QueueModule,
    ConsultationPreventionFormModule,
    ClientsModule.registerAsync([
      {
        name: 'FORM_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('form-services.proto') }),
        inject: [],
      },
      {
        name: 'PRODUCT_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('product-services.proto') }),
        inject: [],
      },
      {
        name: 'ORDER_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('order-services.proto') }),
        inject: [],
      },
    ]),
  ],
  controllers: [MobileClinicController],
  providers: [MobileClinicService, MobileClinicRepository],
})
export class MobileClinicModule { }
