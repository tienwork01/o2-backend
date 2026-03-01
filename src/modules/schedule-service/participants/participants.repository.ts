import { Injectable } from '@nestjs/common';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { Prisma, ScheduleServiceAppointmentParticipant } from '@prisma/client';

@Injectable()
export class ParticipantsRepository {
  constructor(
    private readonly prismaService: PrismaService,
  ) { }

  create(data: Prisma.ScheduleServiceAppointmentParticipantCreateArgs): Promise<ScheduleServiceAppointmentParticipant> {
    return this.prismaService.scheduleServiceAppointmentParticipant.create(data);
  }

  findAll() {
    return this.prismaService.scheduleServiceAppointmentParticipant.findMany();
  }

  findOne(id: number) {
    return `This action returns a #${id} participant`;
  }

  update(id: number, data: Prisma.ScheduleServiceAppointmentParticipantUpdateInput) {
    return this.prismaService.scheduleServiceAppointmentParticipant.update({
      where: { id },
      data,
    });
  }

  deleteByAppointmentId(appointmentId: number) {
    return this.prismaService.scheduleServiceAppointmentParticipant.deleteMany({
      where: { appointmentId },
    });
  }
}
