import { Injectable } from '@nestjs/common';
import { CateServiceCategory, CategoryType, Prisma } from '@prisma/client';
import { jsonArrayFrom, jsonObjectFrom } from 'kysely/helpers/postgres';

import { PrismaService } from '@n-database/prisma/prisma.service';
import { allRecordsCondition } from '@n-utils';
import { OrderByDirectionExpression, sql } from 'kysely';

interface IConstBaseParams {
  platformId: number;
}

interface IFilterParams {
  type?: CategoryType;
  isActive?: boolean;
  isSaleArea?: boolean;
  includeGeneral?: boolean;
  categoryIds?: number[];
  warehouseIds?: number[];
  search?: string;
  sortBy?: string;
  sortDirection?: string;
  complaintTitleIds?: number[];
  complaintGroupTopicIds?: number[];
}

interface ISearchParams {
  search?: string;
}

interface IPaginationParams {
  limit?: number;
  offset?: number;
}

type IFindListCategoryParams = IFilterParams & IPaginationParams & ISearchParams & IConstBaseParams;

type ICountCategoryParams = IFilterParams & ISearchParams & IConstBaseParams;

@Injectable()
export class CategoriesRepository {
  constructor(private readonly prisma: PrismaService) { }

  private readonly categoryModel = this.prisma.cateServiceCategory;

  private readonly searchMode: Prisma.QueryMode = Prisma.QueryMode.insensitive;

  private queryFilter(params: IFindListCategoryParams) {
    const {
      platformId,
      type,
      isActive,
      categoryIds,
      search,
      warehouseIds,
      isSaleArea,
      sortBy,
      sortDirection,
      complaintTitleIds,
      complaintGroupTopicIds,
      includeGeneral = false,
    } = params;
    return this.prisma.kysely.selectFrom('categoryServiceCategories as categories')
      .selectAll('categories')
      .select((eb) => [
        jsonArrayFrom(
          eb.selectFrom('categoryServiceProductServiceTitles as cspst')
            .innerJoin('categoryServiceCategories as productServiceTitle', 'productServiceTitle.id', 'cspst.titleId')
            .where('cspst.isActive', '=', true)
            .whereRef('cspst.productServiceId', '=', 'categories.id')
            .selectAll('productServiceTitle'),
        ).$notNull().as('productServiceTitles'),
      ])
      .where('categories.platformId', '=', platformId)
      .$if(type && type.length > 0, (qb) => qb.where(sql<string>`CAST(categories.category_type AS TEXT)`, '=', type))
      .$if(isActive !== undefined, (qb) => qb.where('categories.isActive', '=', isActive))
      .$if(categoryIds && categoryIds.length > 0, (qb) => qb.where('categories.id', 'in', categoryIds))
      .$if(!!search, (qb) =>
        qb.where((eb) => eb.or([
          eb('categories.name', 'ilike', `%${search}%`),
        ])))
      .$if(
        type === CategoryType.stock_zone,
        (qb) => qb.select((eb) => [
          jsonObjectFrom(
            eb.selectFrom('categoryServiceCategories as csc2')
              .select([
                'csc2.id as warehouseId',
                'csc2.name',
                'csc2.color',
                sql<number>`CAST(categories.metadata ->>'isSaleArea' as BOOLEAN)`.as('isSaleArea'),
              ])
              .where('csc2.platformId', '=', platformId)
              .whereRef('csc2.id', '=', sql<number>`CAST(categories.metadata ->>'warehouseId' AS INTEGER)`),
          ).as('metadata'),
        ]),
      )
      // .$if(
      //   type === CategoryType.product_consumables,
      //   (qb) => qb.select((eb) => [
      //     jsonObjectFrom(
      //       eb.selectFrom('categoryServiceCategories as csc2')
      //         .select([
      //           'csc2.id as consumerUnitId',
      //           'csc2.name as consumerUnitName',
      //           sql<number>`CAST(categories.metadata ->>'quantityPerCustomer' AS FLOAT)`.as('quantityPerCustomer'),
      //           sql<string>`CAST(categories.metadata ->>'formula' AS TEXT)`.as('formula'),
      //         ])
      //         .where('csc2.platformId', '=', platformId)
      //         .whereRef('csc2.id', '=', sql<number>`CAST(categories.metadata ->>'consumerUnitId' AS INTEGER)`),
      //     ).as('metadata'),
      //   ]),
      // )
      .$if(
        type === CategoryType.complaint_group_topic,
        (qb) => qb.select((eb) => [
          jsonObjectFrom(
            eb.selectFrom('categoryServiceCategories as csc2')
              .select([
                'csc2.id as complaintTitleId',
                'csc2.name as complaintTitleName',
              ])
              .where('csc2.platformId', '=', platformId)
              .whereRef('csc2.id', '=', sql<number>`CAST(categories.metadata ->>'complaintTitleId' AS INTEGER)`),
          ).as('metadata'),
        ]),
      )
      .$if(
        type === CategoryType.complaint_topic,
        (qb) => qb.select((eb) => [
          jsonObjectFrom(
            eb.selectFrom('categoryServiceCategories as csc2')
              .leftJoin('categoryServiceCategories as csc3', (join) =>
                join.onRef('csc3.id', '=', sql<number>`CAST(csc2.metadata ->>'complaintTitleId' AS INTEGER)`))
              .select([
                'csc2.id as complaintGroupTopicId',
                'csc2.name as complaintGroupTopicName',
                'csc3.id as complaintTitleId',
                'csc3.name as complaintTitleName',
                sql<string>`CAST(categories.metadata->>'customerExchangeScript' AS TEXT)`.as('customerExchangeScript'),
              ])
              .where('csc2.platformId', '=', platformId)
              .whereRef('csc2.id', '=', sql<number>`CAST(categories.metadata ->>'complaintGroupTopicId' AS INTEGER)`),
          ).as('metadata'),
        ]),
      )
      .$if(warehouseIds && warehouseIds.length > 0, (subQuery) => subQuery.where(sql<number>`CAST(categories.metadata ->>'warehouseId' AS INTEGER)`, 'in', warehouseIds))
      .$if(
        complaintGroupTopicIds && complaintGroupTopicIds.length > 0,
        (subQuery) =>
          subQuery.where(
            sql<number>`CAST(categories.metadata ->>'complaintGroupTopicId' AS INTEGER)`,
            'in',
            complaintGroupTopicIds,
          ),
      )
      .$if(
        complaintTitleIds && complaintTitleIds.length > 0,
        (subQuery) =>
          subQuery.where(
            sql<number>`CAST(categories.metadata ->>'complaintTitleId' AS INTEGER)`,
            'in',
            complaintTitleIds,
          ),
      )
      .$if(isSaleArea !== undefined, (subQuery) => subQuery.where(sql<boolean>`CAST(categories.metadata ->>'isSaleArea' AS BOOLEAN)`, '=', isSaleArea))
      .$if(!includeGeneral, (subQuery) => subQuery.where(sql`categories.metadata ->>'isGeneral'`, 'is', null))
      // Sort
      .orderBy('categories.isActive', 'desc')
      .$if(sortBy === 'name' && !!sortDirection, (qb) =>
        qb.orderBy('categories.name', sortDirection as OrderByDirectionExpression))
      .$if(sortBy === 'createdAt' && !!sortDirection, (qb) =>
        qb.orderBy('categories.createdAt', sortDirection as OrderByDirectionExpression))
      .$if(sortBy === 'id' && !!sortDirection, (qb) =>
        qb.orderBy('categories.id', sortDirection as OrderByDirectionExpression))
      .$if(!sortBy && !sortDirection, (qb) => qb.orderBy('createdAt', 'desc'));
  }

  async createCategory(newCategoryData: Prisma.CateServiceCategoryCreateInput): Promise<CateServiceCategory> {
    return this.categoryModel.create({
      data: newCategoryData,
    });
  }

  async findListCategory(params: IFindListCategoryParams) {
    const { limit, offset } = params;

    return this.queryFilter(params).limit(limit).offset(offset).execute();
  }

  async countCategory(params: ICountCategoryParams): Promise<number> {
    const {
      platformId, type, isActive, categoryIds, search,
    } = params;
    const whereClause = this.whereCondition(platformId, type, isActive, categoryIds, search);

    return this.categoryModel.count({
      where: whereClause,
    });
  }

  private whereCondition(platformId: number, type?: CategoryType, isActive?: boolean, categoryIds?: number[], search?: string) {
    const searchCondition = this.searchCondition(search);
    const filterCondition = this.filterCondition(isActive, type, categoryIds);

    return {
      platformId,
      ...searchCondition,
      ...filterCondition,
    };
  }

  private filterCondition(isActive?: boolean, type?: CategoryType, categoryIds?: number[]) {
    const activeCondition = isActive !== undefined ? { isActive } : allRecordsCondition;
    const filterClause: Prisma.CateServiceCategoryWhereInput = {
      categoryType: type,
      id: {
        in: categoryIds,
      },
      ...activeCondition,
    };

    return filterClause;
  }

  private searchCondition(search: string) {
    const searchCondition = search
      ? {
        name: {
          contains: search,
          mode: this.searchMode,
        },
      }
      : {};

    return searchCondition;
  }

  findByName(platformId: number, name: string, categoryType: CategoryType): Promise<CateServiceCategory | null> {
    return this.categoryModel.findFirst({
      where: {
        platformId,
        name,
        categoryType,
        ...allRecordsCondition,
      },
    });
  }

  findStockZoneByNameAndWarehouse(platformId: number, name: string, warehouseId: number): Promise<CateServiceCategory | null> {
    return this.categoryModel.findFirst({
      where: {
        platformId,
        name,
        ...allRecordsCondition,
        metadata: {
          path: ['warehouseId'],
          equals: warehouseId,
        },
      },
    });
  }

  async findById(platformId: number, id: number): Promise<CateServiceCategory | null> {
    const query: Prisma.CateServiceCategoryFindUniqueArgs = {
      where: {
        platformId,
        id,
        ...allRecordsCondition,
      },
    };

    return this.categoryModel.findUnique(query);
  }

  updateCategory(platformId: number, id: number, updateCategoryData: Prisma.CateServiceCategoryUpdateInput): Promise<CateServiceCategory> {
    return this.categoryModel.update({
      where: { id, platformId },
      data: updateCategoryData,
    });
  }

  getCategories(filter: IFindListCategoryParams) {
    return this.queryFilter(filter).execute();
  }

  async checkCategoriesExistence(ids: number[], platformId: number): Promise<boolean> {
    const checkCategoriesExistence = await this.categoryModel.findMany({
      select: {
        id: true,
      },
      where: {
        id: {
          in: ids,
        },
        platformId,
      },
    });

    return checkCategoriesExistence.length === ids.length;
  }

  async separateCategories(categories: number[]): Promise<number[][]> {
    if (!categories || !categories.length) {
      return [];
    }

    const categoriesResult = await this.categoryModel.findMany({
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

  public async updateAvailableQuantity(platformId: number, warehouseId: number) {
    return this.prisma.$executeRawUnsafe('CALL update_available_quantity($1::int, $2::int, $3::int[])', warehouseId, platformId, []);
  }

  public async findByIdWithType(platformId: number, id: number, type: CategoryType): Promise<CateServiceCategory | null> {
    return this.categoryModel.findFirst({
      where: {
        platformId,
        id,
        categoryType: type,
      },
    });
  }

  public async updateDefault(platformId: number, id: number, type: CategoryType): Promise<CateServiceCategory> {
    const oldDefaultCategory = await this.categoryModel.findFirst({
      where: {
        platformId,
        categoryType: type,
        isDefault: true,
      },
    });

    if (oldDefaultCategory) {
      await this.categoryModel.update({
        where: {
          id: oldDefaultCategory.id,
          platformId,
          categoryType: type,
        },
        data: {
          isDefault: false,
        },
      });
    }

    return this.categoryModel.update({
      where: {
        id,
        platformId,
        categoryType: type,
      },
      data: {
        isDefault: true,
      },
    });
  }

  public async updateStudent(platformId: number, id: number): Promise<CateServiceCategory> {
    const oldStudentCategory = await this.categoryModel.findFirst({
      where: {
        platformId,
        categoryType: CategoryType.customer_group,
        metadata: {
          path: ['isStudent'],
          equals: true,
        },
      },
    });

    if (oldStudentCategory) {
      await this.categoryModel.update({
        where: {
          id: oldStudentCategory.id,
        },
        data: {
          metadata: {
            ...oldStudentCategory.metadata as Record<string, any>,
            isStudent: false,
          },
        },
      });
    }

    const foundCategory = await this.categoryModel.findFirst({
      where: { platformId, id },
    });

    return this.categoryModel.update({
      where: {
        platformId,
        id,
      },
      data: {
        metadata: {
          ...foundCategory.metadata as Record<string, any>,
          isStudent: true,
        },
      },
    });
  }

  findComplaintGroupTopicByNameAndComplaintTitle(
    platformId: number,
    name: string,
    complaintTitleId: number,
  ): Promise<CateServiceCategory | null> {
    return this.categoryModel.findFirst({
      where: {
        platformId,
        name,
        ...allRecordsCondition,
        metadata: {
          path: ['complaintTitleId'],
          equals: complaintTitleId,
        },
      },
    });
  }

  findComplaintTopicByNameAndComplaintGroupTopic(
    platformId: number,
    name: string,
    complaintGroupTopicId: number,
  ): Promise<CateServiceCategory | null> {
    return this.categoryModel.findFirst({
      where: {
        platformId,
        name,
        ...allRecordsCondition,
        metadata: {
          path: ['complaintGroupTopicId'],
          equals: complaintGroupTopicId,
        },
      },
    });
  }

  async getCustomerExchangeScriptByTopicIds(platformId: number, topicIds: number[]): Promise<Record<number, string | null>> {
    const categories = await this.categoryModel.findMany({
      where: {
        platformId,
        id: { in: topicIds },
        categoryType: CategoryType.complaint_topic,
      },
    });

    return categories.reduce((acc, category) => {
      acc[category.id] = (category.metadata as Record<string, string>)?.customerExchangeScript || null;
      return acc;
    }, {} as Record<number, string>);
  }

  async createProductServiceTitles(platformId: number, productServiceId: number, titleIds: number[]): Promise<void> {
    await this.prisma.categoryServiceProductServiceTitle.createMany({
      data: titleIds.map((titleId) => ({
        platformId,
        productServiceId,
        titleId,
      })),
    });
  }

  async updateProductServiceTitles(platformId: number, productServiceId: number, newTitleIds: number[]): Promise<void> {
    await this.prisma.categoryServiceProductServiceTitle.updateMany({
      where: {
        platformId,
        productServiceId,
      },
      data: {
        isActive: false,
      },
    });

    await this.prisma.categoryServiceProductServiceTitle.createMany({
      data: newTitleIds.map((titleId) => ({
        platformId,
        productServiceId,
        titleId,
      })),
    });
  }

  async getProductServiceTitles(platformId: number, productServiceId: number) {
    return this.prisma.categoryServiceProductServiceTitle.findMany({
      where: {
        platformId,
        productServiceId,
        isActive: true,
      },
      include: {
        title: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });
  }
}
