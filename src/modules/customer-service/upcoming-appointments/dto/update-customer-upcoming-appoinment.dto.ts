import { PartialType } from '@nestjs/swagger';
import { CreateCustomerUpcomingAppointmentDto, CreateCustomerUpcomingAppointmentParams } from './create-customer-upcoming-appointment.dto';

export class UpdateCustomerUpcomingAppointmentDto extends PartialType(CreateCustomerUpcomingAppointmentDto) { }

export type UpdateCustomerUpcomingAppointmentParams = Partial<CreateCustomerUpcomingAppointmentParams>;
