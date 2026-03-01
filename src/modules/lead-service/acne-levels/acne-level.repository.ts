import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { allRecordsCondition } from '@n-utils';
import { FilterAcneLevelDto } from './dto/filter-acne-level';

@Injectable()
export class AcneLevelsRepository {
  constructor(private readonly prisma: PrismaService) { }

  private whereCondition(platformId: number, filter: FilterAcneLevelDto): Prisma.LeadServiceAcneLevelWhereInput {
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

  async findAll(platformId: number, filter: FilterAcneLevelDto) {
    const { page, pageSize } = filter;

    return this.prisma.leadServiceAcneLevel.findMany({
      where: this.whereCondition(platformId, filter),
      orderBy: {
        id: 'desc',
      },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
  }

  async count(platformId: number, filter: FilterAcneLevelDto) {
    return this.prisma.leadServiceAcneLevel.count({
      where: this.whereCondition(platformId, filter),
    });
  }

  async create(data: Prisma.LeadServiceAcneLevelUncheckedCreateInput) {
    return this.prisma.leadServiceAcneLevel.create({
      data,
    });
  }

  async findById(platformId: number, id: number) {
    return this.prisma.leadServiceAcneLevel.findUnique({
      where: { id, platformId, ...allRecordsCondition },
    });
  }

  async update(platformId: number, id: number, data: Prisma.LeadServiceAcneLevelUncheckedUpdateInput) {
    return this.prisma.leadServiceAcneLevel.update({
      where: { id, platformId },
      data,
    });
  }

  async findByName(platformId: number, name: string) {
    return this.prisma.leadServiceAcneLevel.findFirst({
      where: { name, platformId },
    });
  }

  async findOverlap(platformId: number, min: number, max: number | null) {
    if (max === null) {
      return this.prisma.leadServiceAcneLevel.findMany({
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

    return this.prisma.leadServiceAcneLevel.findMany({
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
    return this.prisma.leadServiceAcneLevel.findFirst({
      where: {
        platformId,
        minScore: { lte: score },
        OR: [
          { maxScore: { gte: score } },
          { maxScore: null },
        ],
      },
    });
  }

  async findAllActive(platformId: number) {
    return this.prisma.leadServiceAcneLevel.findMany({
      where: { platformId, isActive: true },
    });
  }
}
