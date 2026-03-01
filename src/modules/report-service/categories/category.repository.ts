import { PrismaService } from '@n-database/prisma/prisma.service';
import { allRecordsCondition } from '@n-utils';
import { Injectable } from '@nestjs/common';
import { CategoryType, ReportServiceCategory } from '@prisma/client';

@Injectable()
export class CategoryRepository {
  constructor(private readonly prisma: PrismaService) { }

  getCategories(
    platformId: number,
    type: CategoryType,
  ): Promise<ReportServiceCategory[]> {
    return this.prisma.reportServiceCategory.findMany({
      where: {
        categoryType: type,
        platformId,
      },
      orderBy: {
        id: 'asc',
      },
    });
  }

  async checkCategoriesExistence(ids: number[], platformId: number, type?: CategoryType) {
    const checkCategoriesExistence =
      await this.prisma.reportServiceCategory.findMany({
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

    const categoriesResult = await this.prisma.reportServiceCategory.findMany({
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

  getForTemplate(
    platformId: number,
    type: CategoryType,
  ) {
    return this.prisma.reportServiceCategory.findMany({
      where: {
        categoryType: type,
        platformId,
      },
      select: {
        id: true,
        name: true,
      },
    });
  }
}
