import { Module } from '@nestjs/common';
import { UpcomingAppointmentRepository } from './upcoming-appointment.repository';
import { UpcomingAppointmentService } from './upcoming-appointment.service';

@Module({
  imports: [],
  providers: [
    UpcomingAppointmentService,
    UpcomingAppointmentRepository,
  ],
  controllers: [],
  exports: [UpcomingAppointmentService, UpcomingAppointmentRepository],
})
export class UpcomingAppointmentsModule { }
