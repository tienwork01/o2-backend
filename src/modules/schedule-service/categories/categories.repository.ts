import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { ScheduleServiceCategory, CategoryType } from '@prisma/client';

@Injectable()
export class CategoriesRepository {
  constructor(private readonly prisma: PrismaService) {}

  private readonly categoryModel = this.prisma.scheduleServiceCategory;

  getCategories(
    platformId: number,
    type: CategoryType,
  ): Promise<ScheduleServiceCategory[]> {
    return this.categoryModel.findMany({
      where: {
        categoryType: type,
        platformId,
      },
    });
  }

  getCategoryById(id: number): Promise<ScheduleServiceCategory> {
    return this.categoryModel.findUnique({
      where: {
        id,
      },
    });
  }

  // getlistCategoriesbyUserId(userId: number): Promise<ScheduleServiceCategory[]> {
  //   return this.categoryModel.findMany({
  //     where: {

  //     },
  //   });
  // }

  async checkCategoriesExistence(ids: number[], platformId: number, type?: CategoryType) {
    const checkCategoriesExistence =
      await this.prisma.productServiceCategory.findMany({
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
}
