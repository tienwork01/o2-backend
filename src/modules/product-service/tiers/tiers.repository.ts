import { Injectable } from '@nestjs/common';

import { PrismaService } from '@n-database/prisma/prisma.service';

@Injectable()
export class TierRepository {
  constructor(private readonly prisma: PrismaService) { }

  async findDefault(platformId: number) {
    return this.prisma.customerServiceTier.findFirst({
      where: {
        platformId,
        minAccumulatedPoint: 0,
        startDate: { lte: new Date() },
        endDate: { gte: new Date() },
      },
    });
  }

  async checkTiersExistence(ids: number[], platformId: number) {
    const checkTiersExistence =
      await this.prisma.productServiceTier.findMany({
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

    return checkTiersExistence.length === ids.length;
  }

  getForTemplate(
    platformId: number,
  ) {
    return this.prisma.productServiceTier.findMany({
      where: {
        platformId,
        // ...allRecordsCondition,
      },
      select: {
        id: true,
        name: true,
      },
    });
  }
}
