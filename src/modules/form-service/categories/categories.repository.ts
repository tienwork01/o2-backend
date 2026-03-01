import { PrismaService } from '@n-database/prisma/prisma.service';
import { allRecordsCondition } from '@n-utils';
import { Injectable } from '@nestjs/common';
import { CategoryType, FormServiceCategory } from '@prisma/client';

@Injectable()
export class CategoryRepository {
  constructor(private readonly prisma: PrismaService) { }

  private readonly categoryModel = this.prisma.formServiceCategory;

  getCategories(
    platformId: number,
    type: CategoryType,
  ): Promise<FormServiceCategory[]> {
    return this.categoryModel.findMany({
      where: {
        categoryType: type,
        platformId,
      },
    });
  }

  getCategoryById(id: number): Promise<FormServiceCategory> {
    return this.categoryModel.findUnique({
      where: {
        id,
        ...allRecordsCondition,
      },
    });
  }

  async checkCategoriesExistence(ids: number[], platformId: number, type?: CategoryType) {
    const checkCategoriesExistence =
      await this.categoryModel.findMany({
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

  async checkCategoriesExistenceByName(ids: number[], platformId: number, type: CategoryType, name: string) {
    const checkCategoriesExistence =
      await this.categoryModel.findMany({
        select: {
          id: true,
        },
        where: {
          id: {
            in: ids,
          },
          platformId,
          categoryType: type,
          name: {
            contains: name,
            mode: 'insensitive',
          },
        },
      });

    return checkCategoriesExistence.length === ids.length;
  }

  async separateCategories(categories: number[]) {
    if (!categories || !categories.length) {
      return [];
    }

    const categoriesResult = await this.categoryModel.findMany({
      where: {
        id: {
          in: categories,
        },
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

  async getCategoriesByIds(platformId: number, ids: number[]) {
    return this.categoryModel.findMany({
      where: {
        id: {
          in: ids,
        },
        platformId,
      },
    });
  }
}
