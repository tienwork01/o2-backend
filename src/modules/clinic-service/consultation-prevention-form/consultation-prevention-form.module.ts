import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { ClientsModule } from '@nestjs/microservices';
import { ConsultationPreventionFormController } from './consultation-prevention-form.controller';
import { ConsultationPreventionFormService } from './consultation-prevention-form.service';
import { ConsultationPreventionFormRepository } from './consultation-prevention-form.repository';
import { VisitRepository } from '@n-modules/clinic-service/visits/visit.repository';
import { grpcClientOptions } from '../../../grpc-client.options';

@Module({
  imports: [
    HttpModule,
    ClientsModule.registerAsync([
      {
        name: 'FORM_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('form-services.proto') }),
        inject: [],
      },
      {
        name: 'CUSTOMER_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('customer-services.proto') }),
        inject: [],
      },
    ]),
  ],
  controllers: [ConsultationPreventionFormController],
  providers: [ConsultationPreventionFormService, ConsultationPreventionFormRepository, VisitRepository],
  exports: [ConsultationPreventionFormService, ConsultationPreventionFormRepository],
})
export class ConsultationPreventionFormModule { }


