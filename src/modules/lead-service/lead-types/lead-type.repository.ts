import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { allRecordsCondition } from '@n-utils';
import { FilterLeadTypeDto } from './dto/filter-lead-type';

@Injectable()
export class LeadTypesRepository {
  constructor(private readonly prisma: PrismaService) { }

  private whereCondition(platformId: number, filter: FilterLeadTypeDto): Prisma.LeadServiceLeadTypeWhereInput {
    const { search } = filter;
    return {
      platformId,
      ...(search && { name: { contains: search, mode: 'insensitive' } }),
      ...allRecordsCondition,
    };
  }

  async findAll(platformId: number, filter?: FilterLeadTypeDto) {
    const { page, pageSize } = filter;

    return this.prisma.leadServiceLeadType.findMany({
      where: this.whereCondition(platformId, filter),
      orderBy: {
        id: 'desc',
      },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
  }

  async count(platformId: number, filter: FilterLeadTypeDto) {
    return this.prisma.leadServiceLeadType.count({
      where: this.whereCondition(platformId, filter),
    });
  }

  async create(data: Prisma.LeadServiceLeadTypeUncheckedCreateInput) {
    return this.prisma.leadServiceLeadType.create({
      data,
    });
  }

  async findById(platformId: number, id: number) {
    return this.prisma.leadServiceLeadType.findUnique({
      where: { id, platformId, ...allRecordsCondition },
    });
  }

  async update(platformId: number, id: number, data: Prisma.LeadServiceLeadTypeUncheckedUpdateInput) {
    return this.prisma.leadServiceLeadType.update({
      where: { id, platformId },
      data,
    });
  }

  async findByName(platformId: number, name: string) {
    return this.prisma.leadServiceLeadType.findFirst({
      where: { name, platformId },
    });
  }

  async findOverlap(platformId: number, min: number, max: number) {
    return this.prisma.leadServiceLeadType.findMany({
      where: {
        platformId,
        OR: [
          { minPoint: { lte: min }, maxPoint: { gte: max } },
          { minPoint: { lt: max, gte: min } },
          { maxPoint: { lte: max, gt: min } },
        ],
      },
    });
  }

  async findByPoint(platformId: number, point: number) {
    return this.prisma.leadServiceLeadType.findFirst({
      where: { platformId, minPoint: { lte: point }, maxPoint: { gt: point } },
    });
  }

  async findAllActive(platformId: number) {
    return this.prisma.leadServiceLeadType.findMany({
      where: { platformId, isActive: true },
    });
  }
}
