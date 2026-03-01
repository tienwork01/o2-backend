import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { allRecordsCondition } from '@n-utils';
import { FilterAcneLocationDto } from './dto/filter-acne-location';

@Injectable()
export class AcneLocationsRepository {
  constructor(private readonly prisma: PrismaService) { }

  private whereCondition(platformId: number, filter: FilterAcneLocationDto): Prisma.LeadServiceAcneLocationWhereInput {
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

  async findAll(platformId: number, filter: FilterAcneLocationDto) {
    const { page, pageSize } = filter;

    return this.prisma.leadServiceAcneLocation.findMany({
      where: this.whereCondition(platformId, filter),
      orderBy: {
        id: 'desc',
      },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
  }

  async count(platformId: number, filter: FilterAcneLocationDto) {
    return this.prisma.leadServiceAcneLocation.count({
      where: this.whereCondition(platformId, filter),
    });
  }

  async create(data: Prisma.LeadServiceAcneLocationUncheckedCreateInput) {
    return this.prisma.leadServiceAcneLocation.create({
      data,
    });
  }

  async findById(platformId: number, id: number) {
    return this.prisma.leadServiceAcneLocation.findUnique({
      where: { id, platformId, ...allRecordsCondition },
    });
  }

  async update(platformId: number, id: number, data: Prisma.LeadServiceAcneLocationUncheckedUpdateInput) {
    return this.prisma.leadServiceAcneLocation.update({
      where: { id, platformId },
      data,
    });
  }

  async findByName(platformId: number, name: string) {
    return this.prisma.leadServiceAcneLocation.findFirst({
      where: { name, platformId },
    });
  }
}
