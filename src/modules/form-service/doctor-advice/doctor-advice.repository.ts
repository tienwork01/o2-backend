import { Injectable } from '@nestjs/common';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { Prisma } from '@prisma/client';
import { allRecordsCondition } from '@n-utils';
import { FilterDoctorAdviceParams } from './dto/filter-doctor-advice.dto';

@Injectable()
export class DoctorAdviceRepository {
  constructor(
    private readonly prismaService: PrismaService,
  ) { }

  async findAll(platformId: number, creatorId: number, filter: FilterDoctorAdviceParams) {
    const { page, pageSize } = filter;
    return this.prismaService.formServiceDoctorAdvice.findMany({
      where: { platformId, creatorId, ...allRecordsCondition },
      orderBy: { id: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
  }

  async count(platformId: number, creatorId: number) {
    return this.prismaService.formServiceDoctorAdvice.count({
      where: { platformId, creatorId, ...allRecordsCondition },
    });
  }

  async getById(platformId: number, id: number) {
    return this.prismaService.formServiceDoctorAdvice.findFirst({
      where: { id, platformId, ...allRecordsCondition },
    });
  }

  async getByAdvice(platformId: number, creatorId: number, advice: string) {
    return this.prismaService.formServiceDoctorAdvice.findFirst({
      where: {
        creatorId, platformId, advice, ...allRecordsCondition,
      },
    });
  }

  async create(data: Prisma.FormServiceDoctorAdviceUncheckedCreateInput) {
    return this.prismaService.formServiceDoctorAdvice.create({
      data,
    });
  }

  async update(platformId: number, id: number, data: Prisma.FormServiceDoctorAdviceUncheckedUpdateInput) {
    return this.prismaService.formServiceDoctorAdvice.update({
      where: { id, platformId },
      data,
    });
  }
}
