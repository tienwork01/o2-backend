import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';

@Injectable()
export class StatusRepository {
  constructor(
    private readonly prismaService: PrismaService,
  ) { }

  findAll(platformId: number) {
    return this.prismaService.scheduleServiceAppointmentStatus.findMany({
      where: {
        platformId,
      },
    });
  }

  findOne(id: number) {
    return this.prismaService.scheduleServiceAppointmentStatus.findFirst({
      where: {
        id,
      },
    });
  }

  findByName(platformId: number, name: string) {
    return this.prismaService.scheduleServiceAppointmentStatus.findFirst({
      where: {
        platformId,
        name: {
          contains: name,
          mode: 'insensitive',
        },
      },
    });
  }
}
