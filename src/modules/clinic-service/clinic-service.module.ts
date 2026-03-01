import { JwtOptions } from '@n-configs/module-configs';
import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { CategoryModule } from './categories/category.module';
import { CheckupCountModule } from './checkup-count/checkup-count.module';
import { ClinicServiceGrpcController } from './clinic-service-grpc.controller';
import { CoordinationModule } from './coordinations/coordination.module';
import { ConsultationPreventionFormModule } from './consultation-prevention-form/consultation-prevention-form.module';
import { CustomerModule } from './customers/customer.module';
import { DoseLogModule } from './dose-logs/dose-log.module';
import { ImportantNoteModule } from './important-notes/important-notes.module';
import { NoteModule } from './notes/notes.module';
import { PrescriptionsModule } from './prescriptions/prescriptions.module';
import { QueueStaffModule } from './queue-staffs/queue-staff.module';
import { QueueTypeModule } from './queue-types/queue-type.module';
import { QueueModule } from './queues/queue.module';
import { RequestedStaffModule } from './requested-staffs/requested-staff.module';
import { ReviewModule } from './reviews/review.module';
import { ServiceUsageModule } from './service-usage/service-usage.module';
import { ServiceWalletModule } from './service-wallets/service-wallet.module';
import { SocketConnectionModule } from './socket-connections/socket-connection.module';
import { CustomerSocketModule } from './customer-socket/customer-socket.module';
import { TestImageModule } from './test-images/image.module';
import { TreatmentDoseModule } from './treatment-doses/treatment-dose.module';
import { VisitMovementModule } from './visit-movements/visit-movement.module';
import { ListVisitsModule } from './visits-list/list-visits.module';
import { VisitModule } from './visits/visit.module';
import { StaffModule } from './staffs/staff.module';
import { MobileClinicModule } from './mobile-clinic/mobile-clinic.module';
import { ClinicFormResponseModule } from './form-response/form-response.module';

@Module({
  imports: [
    CategoryModule,
    VisitModule,
    QueueModule,
    QueueTypeModule,
    VisitMovementModule,
    RequestedStaffModule,
    CoordinationModule,
    CheckupCountModule,
    SocketConnectionModule,
    CustomerSocketModule,
    QueueStaffModule,
    PrescriptionsModule,
    ServiceWalletModule,
    ServiceUsageModule,
    ClinicServiceModule,
    ReviewModule,
    CustomerModule,
    JwtModule.registerAsync(JwtOptions),
    NoteModule,
    ImportantNoteModule,
    ListVisitsModule,
    TreatmentDoseModule,
    DoseLogModule,
    TestImageModule,
    StaffModule,
    MobileClinicModule,
    ClinicFormResponseModule,
    ConsultationPreventionFormModule,
  ],
  providers: [],
  controllers: [ClinicServiceGrpcController],
  exports: [],
})
export class ClinicServiceModule { }
