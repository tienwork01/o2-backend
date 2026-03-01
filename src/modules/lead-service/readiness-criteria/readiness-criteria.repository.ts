import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { allRecordsCondition } from '@n-utils';
import { FilterReadinessCriteriaDto } from './dto/filter-readiness-criteria.dto';

@Injectable()
export class ReadinessCriteriasRepository {
  constructor(private readonly prisma: PrismaService) { }

  private whereCondition(platformId: number, filter: FilterReadinessCriteriaDto): Prisma.LeadServiceReadinessCriteriaWhereInput {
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

  async findAll(platformId: number, filter: FilterReadinessCriteriaDto) {
    const { page, pageSize } = filter;
    return this.prisma.leadServiceReadinessCriteria.findMany({
      where: this.whereCondition(platformId, filter),
      orderBy: { id: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
  }

  async count(platformId: number, filter: FilterReadinessCriteriaDto) {
    return this.prisma.leadServiceReadinessCriteria.count({
      where: this.whereCondition(platformId, filter),
    });
  }

  async create(data: Prisma.LeadServiceReadinessCriteriaUncheckedCreateInput) {
    return this.prisma.leadServiceReadinessCriteria.create({
      data,
    });
  }

  async findById(platformId: number, id: number) {
    return this.prisma.leadServiceReadinessCriteria.findUnique({
      where: { id, platformId, ...allRecordsCondition },
    });
  }

  async update(platformId: number, id: number, data: Prisma.LeadServiceReadinessCriteriaUncheckedUpdateInput) {
    return this.prisma.leadServiceReadinessCriteria.update({
      where: { id, platformId },
      data,
    });
  }

  async findByName(platformId: number, name: string) {
    return this.prisma.leadServiceReadinessCriteria.findFirst({
      where: { platformId, name },
    });
  }
}

