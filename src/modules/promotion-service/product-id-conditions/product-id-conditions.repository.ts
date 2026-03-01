import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';

@Injectable()
export class ProductIdConditionsRepository {
  constructor(
    private readonly prismaService: PrismaService,
  ) { }

  async create(data: Prisma.PromotionServiceProductIdConditionUncheckedCreateInput) {
    return this.prismaService.promotionServiceProductIdCondition.create({ data });
  }

  async checkExist(platformId: number, promotionId: number, sku: string) {
    return this.prismaService.promotionServiceProductIdCondition.findFirst({
      where: { platformId, promotionId, sku },
    });
  }

  async update(platformId: number, id: number, data: Prisma.PromotionServiceProductIdConditionUncheckedUpdateInput) {
    return this.prismaService.promotionServiceProductIdCondition.update({ where: { platformId, id }, data });
  }

  async findProductIdConditions(platformId: number, promotionId: number, productId: number, page: number, pageSize: number) {
    return this.prismaService.promotionServiceProductIdCondition.findMany({
      where: {
        platformId,
        promotionId,
        ...(productId ? { productId } : {}),
      },
      orderBy: {
        id: 'asc',
      },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
  }

  async countProductIdConditions(platformId: number, promotionId: number) {
    return this.prismaService.promotionServiceProductIdCondition.count({
      where: { platformId, promotionId },
    });
  }
}
