import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { FilterDoseLogsDto } from './dtos/filter-dose-logs.dto';

@Injectable()
export class DoseLogRepository {
  constructor(private readonly prisma: PrismaService) { }

  async create(data: Prisma.ClinicServiceDoseLogCreateInput) {
    return this.prisma.clinicServiceDoseLog.create({ data });
  }

  async findDoseLogs(platformId: number, filter: FilterDoseLogsDto) {
    return this.prisma.clinicServiceDoseLog.findMany({
      where: {
        platformId,
        doseId: filter.doseId,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }
}
