import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { CategoryType, OrderServiceCategory } from '@prisma/client';
import { ExportTypeNames, ImportTypeNames, PAYMENT_METHODS } from '@n-constants';

@Injectable()
export class CategoryRepository {
  constructor(private readonly prisma: PrismaService) { }

  private readonly categoryModel = this.prisma.orderServiceCategory;

  getCategories(
    platformId: number,
    type: CategoryType,
  ): Promise<OrderServiceCategory[]> {
    return this.categoryModel.findMany({
      where: {
        categoryType: type,
        platformId,
      },
    });
  }

  getCategoryById(id: number): Promise<OrderServiceCategory> {
    return this.categoryModel.findUnique({
      where: {
        id,
      },
    });
  }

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

  async getDefaultExportType(platformId: number) {
    return this.categoryModel.findFirst({
      where: {
        platformId,
        categoryType: CategoryType.export_type,
        name: ExportTypeNames.SALES_ORDER,
      },
    });
  }

  async getDefaultImportType(platformId: number) {
    return this.categoryModel.findFirst({
      where: {
        platformId,
        categoryType: CategoryType.import_type,
        name: ImportTypeNames.RETURNED_ORDER,
      },
    });
  }

  async getLoyaltyPointPaymentMethod(platformId: number) {
    return this.categoryModel.findFirst({
      where: {
        platformId,
        categoryType: CategoryType.payment_method,
        name: {
          contains: PAYMENT_METHODS.LOYALTY_POINT,
          mode: 'insensitive',
        },
      },
    });
  }
}
