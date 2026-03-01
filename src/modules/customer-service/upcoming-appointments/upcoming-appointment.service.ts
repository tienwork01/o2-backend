import {
  Injectable,
  OnModuleInit,
} from '@nestjs/common';
import { Errors } from '@n-constants/error.constant';
import { BaseException } from '@n-exceptions/exception.filter';
import { CreateCustomerUpcomingAppointmentDto } from './dto/create-customer-upcoming-appointment.dto';
import { UpdateCustomerUpcomingAppointmentDto } from './dto/update-customer-upcoming-appoinment.dto';
import { UpcomingAppointmentRepository } from './upcoming-appointment.repository';

@Injectable()
export class UpcomingAppointmentService implements OnModuleInit {
  constructor(
    private readonly upcomingAppointmentRepository: UpcomingAppointmentRepository,
  ) { }

  onModuleInit() {
  }

  async createUpcomingAppointment(platformId: number, data: CreateCustomerUpcomingAppointmentDto) {
    const existingAppointment = await this.upcomingAppointmentRepository.findUpcomingAppointmentByCustomerId(data.customerId);

    if (existingAppointment) {
      return this.upcomingAppointmentRepository.updateUpcomingAppointment(platformId, existingAppointment.id, data);
    }

    return this.upcomingAppointmentRepository.createUpcomingAppointment(platformId, data);
  }

  async updateUpcomingAppointment(platformId: number, data: UpdateCustomerUpcomingAppointmentDto) {
    const existingAppointment = await this.upcomingAppointmentRepository.findUpcomingAppointmentByCustomerId(data.customerId);

    if (!existingAppointment) {
      throw new BaseException(Errors.MOBILE_SCHEDULE.APPOINTMENT_NOT_FOUND);
    }

    return this.upcomingAppointmentRepository.updateUpcomingAppointment(platformId, existingAppointment.id, data);
  }

  async cancelUpcomingAppointment(platformId: number, customerId: number) {
    const existingAppointment = await this.upcomingAppointmentRepository.findUpcomingAppointmentByCustomerId(customerId);

    if (!existingAppointment) {
      throw new BaseException(Errors.MOBILE_SCHEDULE.APPOINTMENT_NOT_FOUND);
    }

    return this.upcomingAppointmentRepository.cancelUpcomingAppointment(platformId, existingAppointment.id);
  }
}
