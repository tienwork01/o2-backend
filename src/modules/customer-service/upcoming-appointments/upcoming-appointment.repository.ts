import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { CreateCustomerUpcomingAppointmentDto } from './dto/create-customer-upcoming-appointment.dto';
import { UpdateCustomerUpcomingAppointmentDto } from './dto/update-customer-upcoming-appoinment.dto';

@Injectable()
export class UpcomingAppointmentRepository {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
  ) { }

  async findUpcomingAppointmentByCustomerId(customerId: number) {
    return this.prismaService.customerServiceUpcomingAppointment.findFirst({
      where: {
        customerId,
        isActive: true,
      },
    });
  }

  async updateUpcomingAppointment(platformId: number, id: number, data: UpdateCustomerUpcomingAppointmentDto) {
    return this.txHost.tx.customerServiceUpcomingAppointment.update({
      where: { id },
      data: {
        platformId,
        date: data.date,
        shiftId: data.shiftId,
        shiftStart: data.shiftStart,
        shiftEnd: data.shiftEnd,
      },
    });
  }

  async createUpcomingAppointment(platformId: number, data: CreateCustomerUpcomingAppointmentDto) {
    return this.prismaService.customerServiceUpcomingAppointment.create({
      data: {
        platformId,
        customerId: data.customerId,
        date: data.date,
        shiftId: data.shiftId,
        shiftStart: data.shiftStart,
        shiftEnd: data.shiftEnd,
      },
    });
  }

  async cancelUpcomingAppointment(platformId: number, id: number) {
    return this.prismaService.customerServiceUpcomingAppointment.update({
      where: { id, platformId },
      data: {
        date: null,
        shiftId: null,
        shiftStart: null,
        shiftEnd: null,
      },
    });
  }
}
