import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { allRecordsCondition } from '@n-utils';
import { FilterReadinessLevelDto } from './dto/filter-readiness-level.dto';

@Injectable()
export class ReadinessLevelsRepository {
  constructor(private readonly prisma: PrismaService) { }

  private whereCondition(platformId: number, filter: FilterReadinessLevelDto): Prisma.LeadServiceReadinessLevelWhereInput {
    const { search, isActive } = filter;
    const options = Array.isArray(isActive) ? Array.from(new Set(isActive)) : [];
    const isActiveCondition = options.length > 0
      ? { OR: options.map((value) => ({ isActive: value })) }
      : allRecordsCondition;

    return {
      platformId,
      ...(search && { OR: [{ name: { contains: search, mode: 'insensitive' } }] }),
      ...isActiveCondition,
    };
  }

  async findAll(platformId: number, filter: FilterReadinessLevelDto) {
    const { page, pageSize } = filter;
    return this.prisma.leadServiceReadinessLevel.findMany({
      where: this.whereCondition(platformId, filter),
      orderBy: { id: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
  }

  async count(platformId: number, filter: FilterReadinessLevelDto) {
    return this.prisma.leadServiceReadinessLevel.count({
      where: this.whereCondition(platformId, filter),
    });
  }

  async create(data: Prisma.LeadServiceReadinessLevelUncheckedCreateInput) {
    return this.prisma.leadServiceReadinessLevel.create({
      data,
    });
  }

  async findById(platformId: number, id: number) {
    return this.prisma.leadServiceReadinessLevel.findUnique({
      where: { id, platformId, ...allRecordsCondition },
    });
  }

  async update(platformId: number, id: number, data: Prisma.LeadServiceReadinessLevelUncheckedUpdateInput) {
    return this.prisma.leadServiceReadinessLevel.update({
      where: { id, platformId },
      data,
    });
  }

  async findByName(platformId: number, name: string) {
    return this.prisma.leadServiceReadinessLevel.findFirst({
      where: { platformId, name },
    });
  }

  async findByScore(platformId: number, score: number) {
    return this.prisma.leadServiceReadinessLevel.findFirst({
      where: { platformId, score },
    });
  }
}

