import { Injectable } from '@nestjs/common';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { Prisma } from '@prisma/client';

@Injectable()
export class SocketConnectionRepository {
  constructor(private readonly prismaService: PrismaService) { }

  async create(data: Prisma.ClinicServiceSocketConnectionCreateInput) {
    return this.prismaService.clinicServiceSocketConnection.create({
      data,
    });
  }

  async delete(socketId: string) {
    return this.prismaService.clinicServiceSocketConnection.updateMany({
      where: {
        socketId,
      },
      data: {
        isActive: false,
      },
    });
  }

  async createVisitMovementHistory(data: Prisma.ClinicServiceVisitMovementHistoryUncheckedCreateInput) {
    return this.prismaService.clinicServiceVisitMovementHistory.create({
      data,
    });
  }
}
