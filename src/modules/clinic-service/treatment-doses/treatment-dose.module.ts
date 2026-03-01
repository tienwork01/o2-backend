import { Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { grpcClientOptions } from 'grpc-client.options';
import { CategoryModule } from '../categories/category.module';
import { DoseLogModule } from '../dose-logs/dose-log.module';
import { PrescriptionsModule } from '../prescriptions/prescriptions.module';
import { VisitModule } from '../visits/visit.module';
import { TreatmentDoseController } from './treatment-dose.controller';
import { TreatmentDoseJob } from './treatment-dose.job';
import { TreatmentDoseRepository } from './treatment-dose.repository';
import { TreatmentDoseService } from './treatment-dose.service';

@Module({
  imports: [
    CategoryModule,
    DoseLogModule,
    VisitModule,
    PrescriptionsModule,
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
  controllers: [TreatmentDoseController],
  providers: [
    TreatmentDoseService,
    TreatmentDoseRepository,
    ...(process.env.JOB_INSTANCE === 'true' ? [TreatmentDoseJob] : []),
  ],
  exports: [TreatmentDoseService, TreatmentDoseRepository],
})
export class TreatmentDoseModule { }
