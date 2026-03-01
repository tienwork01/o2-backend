import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { allRecordsCondition } from '@n-utils';
import { FilterLesionDto } from './dto/filter-lesion';

@Injectable()
export class LesionsRepository {
  constructor(private readonly prisma: PrismaService) { }

  private whereCondition(platformId: number, filter: FilterLesionDto): Prisma.LeadServiceLesionWhereInput {
    const { search, isActive } = filter;
    const options = Array.isArray(isActive) ? Array.from(new Set(isActive)) : [];
    const isActiveCondition = options.length > 0
      ? { OR: options.map((value) => ({ isActive: value })) }
      : allRecordsCondition;

    return {
      platformId,
      ...(search && { name: { contains: search, mode: 'insensitive' } }),
      ...isActiveCondition,
    };
  }

  async findAll(platformId: number, filter: FilterLesionDto) {
    const { page, pageSize } = filter;

    return this.prisma.leadServiceLesion.findMany({
      where: this.whereCondition(platformId, filter),
      orderBy: {
        id: 'desc',
      },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
  }

  async count(platformId: number, filter: FilterLesionDto) {
    return this.prisma.leadServiceLesion.count({
      where: this.whereCondition(platformId, filter),
    });
  }

  async create(data: Prisma.LeadServiceLesionUncheckedCreateInput) {
    return this.prisma.leadServiceLesion.create({
      data,
    });
  }

  async findById(platformId: number, id: number) {
    return this.prisma.leadServiceLesion.findUnique({
      where: { id, platformId, ...allRecordsCondition },
    });
  }

  async update(platformId: number, id: number, data: Prisma.LeadServiceLesionUncheckedUpdateInput) {
    return this.prisma.leadServiceLesion.update({
      where: { id, platformId },
      data,
    });
  }

  async findByName(platformId: number, name: string) {
    return this.prisma.leadServiceLesion.findFirst({
      where: { name, platformId },
    });
  }
}
