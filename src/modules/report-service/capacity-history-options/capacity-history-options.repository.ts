import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';

@Injectable()
export class CapacityHistoryOptionsRepository {
  constructor(private readonly prismaService: PrismaService) { }

  async findActive(platformId: number) {
    return this.prismaService.reportServiceCapacityHistoryOption.findMany({
      where: {
        platformId,
        isActive: true,
      },
      orderBy: {
        timeFrameDay: 'asc',
      },
    });
  }

  async deactivate(platformId: number) {
    return this.prismaService.reportServiceCapacityHistoryOption.updateMany({
      where: {
        platformId,
      },
      data: {
        isActive: false,
      },
    });
  }

  async createMany(data: Prisma.ReportServiceCapacityHistoryOptionCreateManyInput[]) {
    return this.prismaService.reportServiceCapacityHistoryOption.createMany({
      data,
    });
  }
}
