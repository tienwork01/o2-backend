import { PermissionGuard } from '@n-guards/permission.guard';
import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { ClientsModule } from '@nestjs/microservices';
import { grpcClientOptions } from 'grpc-client.options';
import { CategoryModule } from '../categories/categories.module';
import { DiseasesModule } from '../diseases/diseases.module';
import { PrescriptionsController } from './prescriptions.controller';
import { PrescriptionsRepository } from './prescriptions.repository';
import { PrescriptionsService } from './prescriptions.service';
import { PrescriptionJob } from './prescriptions.job';

@Module({
  imports: [
    CategoryModule,
    HttpModule,
    DiseasesModule,
    ClientsModule.registerAsync([
      {
        name: 'PRODUCT_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('product-services.proto') }),
        inject: [],
      },
      {
        name: 'CLINIC_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('clinic-services.proto') }),
        inject: [],
      },
      {
        name: 'CUSTOMER_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('customer-services.proto') }),
        inject: [],
      },
      {
        name: 'FORM_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('form-services.proto') }),
        inject: [],
      },
      {
        name: 'AUTH_GRPC_SERVICE',
        useFactory: () => ({ ...grpcClientOptions('auth-services.proto') }),
        inject: [],
      },
    ]),
  ],
  controllers: [PrescriptionsController],
  providers: [
    PrescriptionsService,
    PrescriptionsRepository,
    ...(process.env.JOB_INSTANCE === 'true' ? [PrescriptionJob] : []),
    PermissionGuard,
  ],
  exports: [PrescriptionsService, PrescriptionsRepository, ClientsModule, HttpModule],
})
export class PrescriptionsModule { }
