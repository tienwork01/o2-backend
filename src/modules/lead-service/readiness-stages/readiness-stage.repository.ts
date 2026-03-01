import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { allRecordsCondition } from '@n-utils';
import { FilterReadinessStageDto } from './dto/filter-readiness-stage.dto';

@Injectable()
export class ReadinessStagesRepository {
  constructor(private readonly prisma: PrismaService) { }

  private whereCondition(platformId: number, filter: FilterReadinessStageDto): Prisma.LeadServiceReadinessStageWhereInput {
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

  async findAll(platformId: number, filter: FilterReadinessStageDto) {
    const { page, pageSize } = filter;
    return this.prisma.leadServiceReadinessStage.findMany({
      where: this.whereCondition(platformId, filter),
      orderBy: { id: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
  }

  async count(platformId: number, filter: FilterReadinessStageDto) {
    return this.prisma.leadServiceReadinessStage.count({
      where: this.whereCondition(platformId, filter),
    });
  }

  async create(data: Prisma.LeadServiceReadinessStageUncheckedCreateInput) {
    return this.prisma.leadServiceReadinessStage.create({
      data,
    });
  }

  async findById(platformId: number, id: number) {
    return this.prisma.leadServiceReadinessStage.findUnique({
      where: { id, platformId, ...allRecordsCondition },
    });
  }

  async update(platformId: number, id: number, data: Prisma.LeadServiceReadinessStageUncheckedUpdateInput) {
    return this.prisma.leadServiceReadinessStage.update({
      where: { id, platformId },
      data,
    });
  }

  async findByName(platformId: number, name: string) {
    return this.prisma.leadServiceReadinessStage.findFirst({
      where: { platformId, name },
    });
  }

  async findOverlap(platformId: number, min: number, max: number | null) {
    if (max === null) {
      return this.prisma.leadServiceReadinessStage.findMany({
        where: {
          platformId,
          AND: [
            { minScore: { lte: min } },
            {
              OR: [
                { maxScore: { gte: min } },
                { maxScore: null },
              ],
            },
          ],
        },
      });
    }

    return this.prisma.leadServiceReadinessStage.findMany({
      where: {
        platformId,
        AND: [
          { minScore: { lte: max } },
          {
            OR: [
              { maxScore: { gte: min } },
              { maxScore: null },
            ],
          },
        ],
      },
    });
  }

  async findByScore(platformId: number, score: number) {
    return this.prisma.leadServiceReadinessStage.findFirst({
      where: {
        platformId,
        isActive: true,
        minScore: { lte: score },
        OR: [
          { maxScore: { gte: score } },
          { maxScore: null },
        ],
      },
    });
  }

  async findAllActive(platformId: number) {
    return this.prisma.leadServiceReadinessStage.findMany({
      where: { platformId, isActive: true },
    });
  }
}

