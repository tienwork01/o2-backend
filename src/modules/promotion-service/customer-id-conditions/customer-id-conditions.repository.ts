import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';

@Injectable()
export class CustomerIdConditionsRepository {
  constructor(
    private readonly prismaService: PrismaService,
  ) { }

  async create(data: Prisma.PromotionServiceCustomerIdConditionUncheckedCreateInput) {
    return this.prismaService.promotionServiceCustomerIdCondition.create({ data });
  }

  async checkExist(platformId: number, promotionId: number, customerId: number) {
    return this.prismaService.promotionServiceCustomerIdCondition.findFirst({
      where: { platformId, promotionId, customerId },
    });
  }

  async update(platformId: number, id: number, data: Prisma.PromotionServiceCustomerIdConditionUncheckedUpdateInput) {
    return this.prismaService.promotionServiceCustomerIdCondition.update({ where: { platformId, id }, data });
  }

  async findCustomerIdConditions(platformId: number, promotionId: number, customerId: number, page: number, pageSize: number) {
    return this.prismaService.promotionServiceCustomerIdCondition.findMany({
      where: {
        platformId,
        promotionId,
        ...(customerId ? { customerId } : {}),
      },
      orderBy: {
        id: 'asc',
      },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
  }

  async countCustomerIdConditions(platformId: number, promotionId: number) {
    return this.prismaService.promotionServiceCustomerIdCondition.count({
      where: { platformId, promotionId },
    });
  }
}
