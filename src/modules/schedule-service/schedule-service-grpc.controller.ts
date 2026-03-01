import {
  Controller,
} from '@nestjs/common';
import { GrpcMethod } from '@nestjs/microservices';
import { AppointmentsService } from './appointments/appointments.service';

@Controller()
export class ScheduleServiceGrpcController {
  constructor(
    private readonly appointmentService: AppointmentsService,
  ) { }

  @GrpcMethod('ScheduleServices', 'markAsArrived')
  async markAsArrived(data: {
    appointmentId: number;
    platformId: number;
    arrivalTime: string;
  }) {
    const result = await this.appointmentService.markAsArrived(data.platformId, data.appointmentId, data.arrivalTime);
    return { statusId: result.id };
  }

  @GrpcMethod('ScheduleServices', 'getAppointmentById')
  async getAppointmentById(data: {
    appointmentId: number;
    platformId: number;
  }) {
    const result = await this.appointmentService.getAppointmentById(data.platformId, data.appointmentId);
    return { result };
  }

  @GrpcMethod('ScheduleServices', 'markNotArrived')
  async markNotArrived(data: {
    appointmentId: number;
    platformId: number;
  }) {
    await this.appointmentService.markAsNotArrived(data.platformId, data.appointmentId);
  }
}
