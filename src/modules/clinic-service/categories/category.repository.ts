import { PrismaService } from '@n-database/prisma/prisma.service';
import { allRecordsCondition } from '@n-utils';
import { Injectable } from '@nestjs/common';
import { CategoryType, ProductServiceCategory } from '@prisma/client';

@Injectable()
export class CategoryRepository {
  constructor(private readonly prisma: PrismaService) { }

  getCategories(
    platformId: number,
    type: CategoryType,
  ): Promise<ProductServiceCategory[]> {
    return this.prisma.clinicServiceCategory.findMany({
      where: {
        categoryType: type,
        platformId,
      },
    });
  }

  getGeneralCategory(
    platformId: number,
    type: CategoryType,
  ): Promise<ProductServiceCategory> {
    return this.prisma.clinicServiceCategory.findFirst({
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

  async checkCategoriesExistence(ids: number[], platformId: number, type?: CategoryType) {
    const checkCategoriesExistence =
      await this.prisma.clinicServiceCategory.findMany({
        select: {
          id: true,
        },
        where: {
          id: {
            in: ids,
          },
          platformId,
          categoryType: type ?? undefined,
        },
      });

    return checkCategoriesExistence.length === ids.length;
  }

  async findCategoryById(id: number, platformId: number, type?: CategoryType) {
    return this.prisma.clinicServiceCategory.findFirst({
      where: {
        id,
        platformId,
        categoryType: type ?? undefined,
      },
    });
  }

  async findCategoryByName(platformId: number, names: string[], type?: CategoryType) {
    return this.prisma.clinicServiceCategory.findMany({
      where: {
        platformId,
        categoryType: type ?? undefined,
        name: {
          in: names,
        },
      },
    });
  }

  async separateCategories(categories: number[]) {
    if (!categories || !categories.length) {
      return [];
    }

    const categoriesResult = await this.prisma.clinicServiceCategory.findMany({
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
}
