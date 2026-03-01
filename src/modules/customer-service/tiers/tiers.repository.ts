import { Injectable } from '@nestjs/common';
import { Prisma, CustomerServiceTier } from '@prisma/client';

import { Errors, SortOrder } from '@n-constants';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { BaseException } from '@n-exceptions';
import { allRecordsCondition } from '@n-utils';
import { FilterTierDto } from './dtos/filter-tier.dto';

@Injectable()
export class TiersRepository {
  constructor(
    private readonly prismaService: PrismaService,
  ) { }

  async getListTiers(platformId: number, filter: FilterTierDto) {
    return this.prismaService.customerServiceTier.findMany({
      where: {
        platformId,
        ...(filter.search && {
          name: {
            contains: filter.search,
            mode: 'insensitive',
          },
        }),
        ...allRecordsCondition,
      },
      orderBy: {
        createdAt: SortOrder.DESC,
      },
    });
  }

  async getTiersByIds(platformId: number, ids: number[]) {
    return this.prismaService.customerServiceTier.findMany({
      where: {
        id: { in: ids },
        platformId,
      },
    });
  }

  async checkTiersExistence(platformId: number, ids: number[]) {
    const checkTiersExistence = await this.prismaService.customerServiceTier.findMany({
      select: {
        id: true,
      },
      where: {
        id: {
          in: ids,
        },
        platformId,
      },
    });

    if (checkTiersExistence.length !== ids.length) throw new BaseException(Errors.TIER.TIER_NOT_FOUND);
  }

  async create(tierCreateArgs: Prisma.CustomerServiceTierCreateArgs) {
    return this.prismaService.customerServiceTier.create(
      tierCreateArgs,
    );
  }

  async update(
    id: number,
    platformId: number,
    tierUpdateInput: Prisma.CustomerServiceTierUpdateInput,
  ) {
    return this.prismaService.customerServiceTier.update({
      where: {
        id,
        platformId,
      },
      data: tierUpdateInput,
    });
  }

  async getTierById(id: number): Promise<CustomerServiceTier> {
    return this.prismaService.customerServiceTier.findFirst({
      where: {
        id,
        ...allRecordsCondition,
      },
    });
  }

  async getTierByTransactionValue(platformId: number, minAccumulatedPoint: number, maxAccumulatedPoint: number) {
    return this.prismaService.customerServiceTier.findFirst({
      where: {
        platformId,
        minAccumulatedPoint,
        maxAccumulatedPoint,
      },
    });
  }

  async checkTierExistence(platformId: number, name: string): Promise<boolean> {
    const tier = await this.prismaService.customerServiceTier.findFirst({
      where: {
        platformId,
        name,
      },
    });

    return !!tier;
  }

  async getOverlapMinMax(min: number, max: number, excludeTierId?: number): Promise<CustomerServiceTier[]> {
    let whereCondition: Prisma.CustomerServiceTierWhereInput[];

    if (max === 0 || !max) {
      whereCondition = [
        {
          OR: [
            { maxAccumulatedPoint: 0 },
            { maxAccumulatedPoint: { gt: min } },
            { minAccumulatedPoint: { gt: min } },
          ],
        },
      ];
    } else {
      whereCondition = [
        {
          OR: [
            { minAccumulatedPoint: { lte: min }, maxAccumulatedPoint: { gte: max } },
            { minAccumulatedPoint: { lt: max, gte: min } },
            { maxAccumulatedPoint: { lte: max, gt: min } },
          ],
        },
      ];
    }

    if (excludeTierId) {
      whereCondition.push({ NOT: { id: excludeTierId } });
    }

    return this.prismaService.customerServiceTier.findMany({ where: { AND: whereCondition } });
  }
}
