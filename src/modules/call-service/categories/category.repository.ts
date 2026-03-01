import { Injectable } from '@nestjs/common';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { CategoryType, WarehouseServiceCategory, Prisma } from '@prisma/client';
import { allRecordsCondition } from '@n-utils';

@Injectable()
export class CategoryRepository {
  constructor(private readonly prismaService: PrismaService) { }

  private readonly categoryModel = this.prismaService.callServiceCategory;

  getCategories(
    platformId: number,
    type: CategoryType,
  ): Promise<WarehouseServiceCategory[]> {
    return this.categoryModel.findMany({
      where: {
        categoryType: type,
        platformId,
      },
    });
  }

  getCategoryById(id: number, platformId: number): Promise<WarehouseServiceCategory> {
    return this.categoryModel.findUnique({
      where: {
        id,
        platformId,
      },
    });
  }

  async checkCategoriesExistence(ids: number[], platformId: number, type?: CategoryType) {
    const checkCategoriesExistence =
      await this.prismaService.productServiceCategory.findMany({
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

  async findById(platformId: number, id: number) {
    const query: Prisma.CallServiceCategoryFindUniqueArgs = {
      where: {
        platformId,
        id,
        ...allRecordsCondition,
      },
    };

    return this.categoryModel.findUnique(query);
  }
}
