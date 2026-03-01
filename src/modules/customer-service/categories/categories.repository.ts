import { PrismaService } from '@n-database/prisma/prisma.service';
import { allRecordsCondition } from '@n-utils';
import { Injectable } from '@nestjs/common';
import { CategoryType, CustomerServiceCategory } from '@prisma/client';

@Injectable()
export class CategoriesRepository {
  constructor(private readonly prisma: PrismaService) { }

  getCategories(
    platformId: number,
    type: CategoryType,
  ): Promise<CustomerServiceCategory[]> {
    return this.prisma.customerServiceCategory.findMany({
      where: {
        categoryType: type,
        platformId,
      },
    });
  }

  async checkCategoriesExistence(ids: number[], platformId: number, type?: CategoryType) {
    const uniqueIds = Array.from(new Set(ids));

    const checkCategoriesExistence =
      await this.prisma.customerServiceCategory.findMany({
        select: {
          id: true,
        },
        where: {
          id: {
            in: uniqueIds,
          },
          platformId,
          categoryType: type ?? undefined,
        },
      });

    return checkCategoriesExistence.length === uniqueIds.length;
  }

  async separateCategories(categories: number[]) {
    if (!categories || !categories.length) {
      return [];
    }

    const categoriesResult = await this.prisma.customerServiceCategory.findMany({
      where: {
        id: {
          in: categories,
        },
        ...allRecordsCondition,
      },
    });

    const groupedIds: { [key: string]: number[] } = {};

    categoriesResult.forEach((item) => {
      const { id, categoryType } = item;
      if (!groupedIds[categoryType]) {
        groupedIds[categoryType] = [id];
      } else {
        groupedIds[categoryType].push(id);
      }
    });

    const categoryConditions: number[][] = Object.values(groupedIds);

    return categoryConditions;
  }

  getGeneralCategory(
    platformId: number,
    type: CategoryType,
  ): Promise<CustomerServiceCategory> {
    return this.prisma.customerServiceCategory.findFirst({
      where: {
        categoryType: type,
        platformId,
        metadata: {
          path: ['isGeneral'],
          equals: true,
        },
      },
    });
  }
}
