import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { AuthServiceCategory, CategoryType } from '@prisma/client';
import { allRecordsCondition } from '@n-utils';

@Injectable()
export class CategoriesRepository {
  constructor(private readonly prisma: PrismaService) { }

  getCategories(
    platformId: number,
    type: CategoryType,
    ids?: number[],
  ): Promise<AuthServiceCategory[]> {
    return this.prisma.authServiceCategory.findMany({
      where: {
        categoryType: type,
        platformId,
        ...(ids?.length ? { id: { in: ids } } : {}),
      },
    });
  }

  async checkCategoriesExistence(ids: number[], platformId: number, isAll: boolean = false) {
    const checkCategoriesExistence =
      await this.prisma.authServiceCategory.findMany({
        select: {
          id: true,
        },
        where: {
          id: {
            in: ids,
          },
          platformId,
          ...(isAll ? allRecordsCondition : { isActive: true }),
        },
      });

    return checkCategoriesExistence.length === ids.length;
  }

  async separateCategories(categories: number[]) {
    if (!categories || !categories.length) {
      return [];
    }

    const categoriesResult = await this.prisma.authServiceCategory.findMany({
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

  async getListCategoriesByUserId(userId: number, categoryType: CategoryType) {
    const categories = await this.prisma.authServiceCategory.findMany({
      select: {
        id: true,
      },
      where: {
        categoryUsers: {
          some: {
            userId,
          },
        },
        categoryType,
      },
    });

    return categories.map((category) => category.id);
  }

  async getListCategoriesAndNameByUserId(userId: number, categoryType: CategoryType) {
    const categories = await this.prisma.authServiceUsersOnCategories.findMany({
      include: {
        category: true,
      },
      where: {
        userId,
        category: {
          categoryType,
        },
      },
      orderBy: {
        id: 'asc',
      },
    });

    return categories.map((category) => ({
      id: category.category.id,
      name: category.category.name,
    }));
  }

  async getChildCategories(platformId: number, parentId: number): Promise<AuthServiceCategory[]> {
    return this.prisma.cateServiceCategory.findMany({
      where: {
        metadata: {
          path: ['parentId'],
          equals: parentId,
        },
      },
    });
  }

  async getCategoryById(platformId: number, categoryId: number): Promise<AuthServiceCategory> {
    return this.prisma.cateServiceCategory.findFirst({
      where: {
        id: categoryId,
        platformId,
      },
    });
  }

  async separateCategoriesWithName(categories: number[]) {
    if (!categories || !categories.length) {
      return {};
    }

    const categoriesResult = await this.prisma.authServiceCategory.findMany({
      select: {
        id: true,
        name: true,
        categoryType: true,
      },
      where: {
        id: {
          in: categories,
        },
        ...allRecordsCondition,
      },
    });

    const groupedCategories: { [key: string]: Array<{ id: number; name: string }> } = {};

    categoriesResult.forEach((item) => {
      const { id, name, categoryType } = item;
      if (!groupedCategories[categoryType]) {
        groupedCategories[categoryType] = [{ id, name }];
      } else {
        groupedCategories[categoryType].push({ id, name });
      }
    });

    return groupedCategories;
  }
}
