import {
  COMMON_CONSTANT,
  STUDENT_CUSTOMER_GROUP_ID,
  DEFAULT_CUSTOMER_GROUP_ID,
  Errors,
} from '@n-constants';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { PaginationParamsDto } from '@n-dtos';
import { BaseException } from '@n-exceptions';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { OrderByDirectionExpression } from 'kysely';
import { PrismaReplicaService } from '@n-database/prisma/prisma-replica.service';
import moment from 'moment-timezone';
import { FilterPriceDto } from './dto/filter-product-price.dto';

@Injectable()
export class ProductPriceRepository {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly prismaReplicaService: PrismaReplicaService,
  ) { }

  queryFilter(platformId: number, filter: FilterPriceDto, isExport: boolean = false) {
    const prisma = isExport ? this.prismaReplicaService : this.prismaService;
    const query = prisma.kysely
      .selectFrom('productServicePrices as prices')

      // Left join productServiceProducts
      .leftJoin(
        'productServiceProducts as products',
        'prices.productId',
        'products.id',
      )
      .leftJoin(
        'productServiceCategories as uom',
        'products.uomId',
        'uom.id',
      )

      // Left join category get branch
      .leftJoin(
        'productServiceCategories as branches',
        'prices.branchId',
        'branches.id',
      )

      // Left join category get customerGroup
      .leftJoin(
        'productServiceCategories as customerGroups',
        'prices.customerGroupId',
        'customerGroups.id',
      )

      // Left join vat get vat
      .leftJoin(
        'productServiceVat as vat',
        'prices.vatId',
        'vat.id',
      )

      // ------------------------------------------- Handle filter -----------------------------------------------------
      .where('prices.platformId', '=', platformId)

      // Filter by branchIds
      .$if(!!filter.branchIds, (qb) =>
        qb.where('prices.branchId', 'in', filter.branchIds))

      // Filter by customerGroupIds
      .$if(!!filter.customerGroupIds, (qb) =>
        qb.where('prices.customerGroupId', 'in', filter.customerGroupIds))

      // Filter by vatIds
      .$if(!!filter.vatIds, (qb) =>
        qb.where('prices.vatId', 'in', filter.vatIds))
      // Filter by start, end
      .$if(!!filter.start && !!filter.end, (qb) =>
        qb.where((eb) =>
          eb.or([
            eb.and([
              eb('prices.end', 'is', null),
              eb('prices.start', '<', filter.end),
            ]),
            eb.and([
              eb('prices.end', '<=', filter.end),
              eb('prices.end', '>=', filter.start),
            ]),
            eb.and([
              eb('prices.start', '>=', filter.start),
              eb('prices.start', '<=', filter.end),
            ]),
            eb.and([
              eb('prices.start', '<=', filter.start),
              eb('prices.end', '>=', filter.end),
            ]),
          ])))

      // Filter by sku
      .$if(!!filter.sku, (qb) =>
        qb.where('products.sku', '=', filter.sku))

      // Filter by createdAt
      .$if(!!filter.createdFrom, (qb) =>
        qb.where('prices.createdAt', '>=', filter.createdFrom))
      .$if(!!filter.createdTo, (qb) =>
        qb.where('prices.createdAt', '<=', filter.createdTo))
      .$if(filter?.isActive !== undefined, (qb) =>
        qb.where('prices.isActive', '=', filter.isActive))

      // search SKU, product name
      .$if(!!filter.search, (qb) =>
        qb.where((eb) => eb.or([
          eb('products.name', 'ilike', `%${filter.search}%`),
          eb('products.sku', 'ilike', `%${filter.search}%`),
        ])));

    return query;
  }

  async findAll(platformId: number, filter: FilterPriceDto & PaginationParamsDto, isExport: boolean = false) {
    const currentTime = new Date();
    // Pick field
    return this.queryFilter(platformId, filter, isExport)
      .selectAll('prices')
      .select([
        'products.name as productName',
        'products.sku as productSku',
        'products.uomId as uomId',
        'products.imageUrl as avatarUrl',
      ])
      .select(['uom.name as uomName'])
      .select([
        'branches.name as branchName',
        'branches.color as branchColor',
      ])
      .select([
        'customerGroups.name as customerGroupName',
        'customerGroups.color as customerGroupColor',
      ])
      .select(['vat.name as vatName', 'vat.rate as vatRate'])
      .$if(!!filter.pageSize, (qb) =>
        qb.limit(filter.pageSize))
      .$if(!!filter.page, (qb) =>
        qb.offset(filter.pageSize * (filter.page - 1)))

      // Sort
      .$if(filter.sortBy === 'name' && !!filter.sortDirection, (qb) =>
        qb.orderBy('productName', filter.sortDirection as OrderByDirectionExpression))
      .$if(filter.sortBy === 'branch' && !!filter.sortDirection, (qb) =>
        qb.orderBy('branchName', filter.sortDirection as OrderByDirectionExpression))
      .$if(filter.sortBy === 'customerGroup' && !!filter.sortDirection, (qb) =>
        qb.orderBy('customerGroupName', filter.sortDirection as OrderByDirectionExpression))
      .$if(filter.sortBy === 'sellingPrice' && !!filter.sortDirection, (qb) =>
        qb.orderBy('sellingPrice', filter.sortDirection as OrderByDirectionExpression))
      .$if(filter.sortBy === 'originalPrice' && !!filter.sortDirection, (qb) =>
        qb.where('prices.start', '<=', currentTime)
          .where((sub) => sub.or([
            sub('prices.end', 'is', null),
            sub('prices.end', '>=', currentTime),
          ]))
          .orderBy('originalPrice', filter.sortDirection as OrderByDirectionExpression))
      .$if(!filter.sortBy && !filter.sortDirection, (qb) =>
        qb.orderBy('createdAt', 'desc'))
      .execute();
  }

  async count(platformId: number, filter: FilterPriceDto & PaginationParamsDto) {
    return this.queryFilter(platformId, filter)
      .select(({ fn }) =>
        fn.count('prices.id').as('count'))
      .executeTakeFirstOrThrow();
  }

  async createWithStrictMode(
    data: Prisma.ProductServicePriceUncheckedCreateInput,
  ) {
    return this.prismaService.productServicePrice.create({
      data,
    });
  }

  async createWithOverrideMode(
    data: Prisma.ProductServicePriceUncheckedCreateInput,
    overlappingProductPriceIds: number[],
  ) {
    const overlappingProductPrices = await this.prismaService.productServicePrice.findMany({
      where: {
        id: { in: overlappingProductPriceIds },
      },
    });

    return this.prismaService.$transaction(async (trx: PrismaService) => {
      const newStartDate = moment(data.start).tz(TIMEZONE_VN).startOf('day');
      // const newEndDate = data.end ? moment(data.end).tz(TIMEZONE_VN).endOf('day') : null;

      const overlappingProduct = overlappingProductPrices.find((item) => {
        const itemStart = item.start ? moment(item.start).tz(TIMEZONE_VN).startOf('day') : null;
        const itemEnd = item.end ? moment(item.end).tz(TIMEZONE_VN).endOf('day') : null;

        return (!itemEnd || itemEnd >= newStartDate) && (!itemStart || itemStart <= newStartDate);
      });

      if (overlappingProduct) {
        const oldEndDate = newStartDate.subtract(1, 'days').endOf('day')
          .toDate();

        if (overlappingProduct.start > oldEndDate) {
          // Cập nhật giá cũ với is_active = fasle
          await trx.productServicePrice.update({
            data: { isActive: false },
            where: { id: overlappingProduct.id },
          });
        } else {
          // Cập nhật giá cũ với `end = ngày trước giá mới`
          await trx.productServicePrice.update({
            data: { end: oldEndDate, isActive: true },
            where: { id: overlappingProduct.id },
          });
        }

        // Nếu giá mới có `end`, tạo bản sao giá cũ với start = end của giá mới + 1 ngày
        // if (newEndDate) {
        //   const newStartAfterEnd = moment(newEndDate).tz(TIMEZONE_VN).add(1, 'days').startOf('day').toDate();
        //   await trx.productServicePrice.create({
        //     data: {
        //       ...overlappingProduct,
        //       id: undefined, // Bỏ id cũ để tạo mới
        //       start: newStartAfterEnd,
        //       end: null, // Giá mới tiếp tục không có end
        //       isActive: true,
        //       createdAt: new Date(),
        //       updatedAt: new Date(),
        //     },
        //   });
        // }
      }

      return trx.productServicePrice.create({ data });
    });
  }

  async findOne(platformId: number, id: number) {
    const result = await this.queryFilter(platformId, {} as FilterPriceDto)
      .selectAll('prices')
      .select([
        'products.name as productName',
        'products.sku as productSku',
        'products.imageUrl as avatarUrl',
        'uom.id as uomId',
        'uom.name as uomName',
        'branches.name as branchName',
        'branches.color as branchColor',
        'customerGroups.name as customerGroupName',
        'customerGroups.color as customerGroupColor',
        'vat.name as vatName',
      ])
      .where('prices.id', '=', id)
      .executeTakeFirst();
    return result;
  }

  async toggleActive(platformId: number, ids: number[], isActive: boolean, mode: 'override' | 'strict') {
    return this.prismaService.$transaction(async (trx: PrismaService) => {
      if (isActive === true) {
        const prices = await trx.productServicePrice.findMany({
          where: {
            id: { in: ids },
            isActive: false,
            platformId,
          },
        });

        const overlappingProductPriceIdsStore = [] as number[];
        // eslint-disable-next-line no-restricted-syntax
        for (const price of prices) {
          const overlappingProductPriceIds = (await this.overlappingProductPriceIds(
            price.platformId,
            price.branchId,
            price.customerGroupId,
            price.productId,
            price.start,
            price.end,
          )).map((item) => item.id);

          if (!!overlappingProductPriceIds && overlappingProductPriceIds.length > 0) {
            if (mode === 'strict') {
              throw new BaseException(Errors.PRODUCT.PRICE_OVERLAPPING);
            }

            overlappingProductPriceIdsStore.push(...overlappingProductPriceIds);
          }
        }

        if (overlappingProductPriceIdsStore.length > 0) {
          await trx.productServicePrice.updateMany({
            data: {
              isActive: false,
            },
            where: {
              id: { in: [...new Set(overlappingProductPriceIdsStore)] },
              platformId,
            },
          });
        }
      }

      return trx.productServicePrice.updateMany({
        data: {
          isActive,
        },
        where: {
          id: { in: ids },
          platformId,
        },
      });
    });
  }

  async overlappingProductPriceIds(
    platformId: number,
    branchId: number,
    customerGroupId: number,
    productId: number,
    start: Date,
    end?: Date,
    priceIds?: number[],
  ) {
    const whereCondition: Prisma.ProductServicePriceWhereInput = {
      platformId,
      branchId,
      customerGroupId,
      productId,
      OR: [
        {
          end: null,
        },
        // When filter.end has a value
        ...(end ? [{ start: { lte: end } }] : []), // the record's start <= filter.end
        // When filter.end is null
        ...(end ? [] : [{ end: { gte: start } }]), // the record's end >= filter.start
      ],
    };

    if (priceIds && priceIds.length) {
      whereCondition.id = { in: priceIds };
    }

    return this.prismaService.productServicePrice.findMany({
      select: {
        id: true,
      },
      where: whereCondition,
    });
  }

  async getForTemplate(platformId: number) {
    return this.queryFilter(platformId, {} as FilterPriceDto)
      .selectAll('prices')
      .select([
        'products.name as productName',
        'products.sku as productSku',
      ])
      .select([
        'uom.id as uomId',
        'uom.name as uomName',
      ])
      .select([
        'branches.id as branchId',
        'branches.name as branchName',
      ])
      .select([
        'customerGroups.id as customerGroupId',
        'customerGroups.name as customerGroupName',
      ])
      .select([
        'vat.id as vatId',
        'vat.name as vatName',
        'vat.rate as vatRate',
      ])
      .limit(COMMON_CONSTANT.DEFAULT_LIMIT_RECORD)
      .execute();
  }

  async findByProductIds(platformId: number, productIds: number[], branchIds: number[]) {
    return this.prismaService.productServicePrice.findMany({
      where: {
        platformId,
        productId: { in: productIds },
        branchId: { in: branchIds },
      },
    });
  }

  async findHighestPricesByProductIds(platformId: number, productIds: number[]) {
    const result = await this.prismaService.productServicePrice.groupBy({
      by: ['productId'],
      where: {
        customerGroupId: { in: [DEFAULT_CUSTOMER_GROUP_ID, STUDENT_CUSTOMER_GROUP_ID] },
        platformId,
        productId: { in: productIds },
        isActive: true,
        start: { lte: moment().utcOffset(7).toDate() },
        OR: [
          { end: null },
          { end: { gte: moment().utcOffset(7).endOf('day').toDate() } },
        ],
      },
      _max: {
        sellingPrice: true,
      },
    });

    return result.map((item) => ({
      productId: item.productId,
      sellingPrice: item._max.sellingPrice,
    }));
  }

  async findByIds(platformId: number, ids: number[]) {
    return this.prismaService.productServicePrice.findMany({
      where: { id: { in: ids }, platformId },
      include: {
        vat: true,
      },
    });
  }
}
