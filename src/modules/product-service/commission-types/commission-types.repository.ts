import { Injectable } from '@nestjs/common';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { allRecordsCondition } from '@n-utils';

@Injectable()
export class CommissionTypeRepository {
  constructor(
    private readonly prismaService: PrismaService,
  ) { }

  findAll(platformId: number) {
    return this.prismaService.productServiceCommissionType.findMany({
      where: {
        platformId,
        ...allRecordsCondition,
      },
    });
  }

  async checkTypeExistence(id: number, platformId: number) {
    const checkTypeExistence =
      await this.prismaService.productServiceCommissionType.count({
        where: {
          id,
          platformId,
        },
      });

    return !!checkTypeExistence;
  }
}
