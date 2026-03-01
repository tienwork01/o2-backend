import { Module } from '@nestjs/common';
import { CategoriesModule } from './categories/categories.module';
import { CustomersModule } from './customers/customers.module';
import { ImageModule } from './images/image.module';
import { NotesModule } from './notes/notes.module';
import { TiersModule } from './tiers/tiers.module';
import { LoyaltyPointTransactionsModule } from './loyalty-point-transactions/loyalty-point-transactions.module';
import { CustomerServiceGrpcController } from './customer-service-grpc.controller';
import { AutocompleteOptionModule } from './autocomplete-options/autocomplete-option.module';
import { NotificationPreferenceModule } from './notification-preferences/notification-preference.module';
import { StaffAssignmentModule } from './staff-assignments/staff-assignment.module';
import { MobileCustomersModule } from './mobile-customer/mobile-customers.module';
import { DermatologyVideoModule } from '../mobile-service/dermatology-video/dermatology-video.module';
import { CustomersFollowModule } from './customers-follow/customers-follow.module';
import { UpcomingAppointmentsModule } from './upcoming-appointments/upcoming-appointment.module';

@Module({
  imports: [
    CustomersModule,
    TiersModule,
    NotesModule,
    CategoriesModule,
    LoyaltyPointTransactionsModule,
    ImageModule,
    AutocompleteOptionModule,
    NotificationPreferenceModule,
    StaffAssignmentModule,
    MobileCustomersModule,
    DermatologyVideoModule,
    CustomersFollowModule,
    UpcomingAppointmentsModule,
  ],
  providers: [],
  controllers: [CustomerServiceGrpcController],
  exports: [],
})
export class CustomerServiceModule { }
