import moment from 'moment-timezone';
import { OrderByDirectionExpression, sql } from 'kysely';
import { Prisma } from '@prisma/client';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { Errors } from '@n-constants';
import { BaseException } from '@n-exceptions';
import { COMMON_CONSTANT } from '@n-constants/common.constant';

import { FilterPriceDto } from './dtos/filter-price.dto';

@Injectable()
export class PriceRepository {
  constructor(
    private readonly prismaService: PrismaService,
  ) { }

  queryFilter(platformId: number, filter: FilterPriceDto) {
    return this.prismaService.kysely
      .selectFrom('purchasingServicePrices as prices')
      .where('prices.platformId', '=', platformId)
      .leftJoin('purchasingServiceSuppliers as suppliers', 'prices.supplierId', 'suppliers.id')
      .$if(!!filter.supplierIds, (qb) => qb.where('prices.supplierId', 'in', filter.supplierIds))
      .$if(!!filter.createdFrom, (qb) => qb.where('prices.createdAt', '>=', filter.createdFrom))
      .$if(!!filter.createdTo, (qb) => qb.where('prices.createdAt', '<=', filter.createdTo))
      .$if(!!filter.start && !!filter.end, (qb) =>
        qb.where((eb) =>
          eb.or([
            eb.and([
              eb('prices.end', 'is', null),
              eb(
                sql`(prices.start AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Ho_Chi_Minh')`,
                '<',
                sql`(${filter.end})`,
              ),
            ]),
            eb.and([
              eb(
                sql`(prices.end AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Ho_Chi_Minh')`,
                '<=',
                sql`(${filter.end})`,
              ),
              eb(
                sql`(prices.end AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Ho_Chi_Minh')`,
                '>=',
                sql`(${filter.start})`,
              ),
            ]),
            eb.and([
              eb(
                sql`(prices.start AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Ho_Chi_Minh')`,
                '>=',
                sql`(${filter.start})`,
              ),
              eb(
                sql`(prices.start AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Ho_Chi_Minh')`,
                '<=',
                sql`(${filter.end})`,
              ),
            ]),
            eb.and([
              eb(
                sql`(prices.start AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Ho_Chi_Minh')`,
                '<=',
                sql`(${filter.start})`,
              ),
              eb(
                sql`(prices.end AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Ho_Chi_Minh')`,
                '>=',
                sql`(${filter.end})`,
              ),
            ]),
          ])))
      .$if(!!filter.creatorIds, (qb) => qb.where('prices.creatorId', 'in', filter.creatorIds))
      .$if(filter?.status === 'active', (qb) =>
        qb.where('prices.isActive', '=', true))
      .$if(filter?.status === 'inactive', (qb) =>
        qb.where('prices.isActive', '=', false))
      .$if(!!filter.search, (qb) =>
        qb.where((eb) => eb.or([
          eb('prices.productName', 'ilike', `%${filter.search}%`),
          eb('prices.sku', 'ilike', `%${filter.search}%`),
        ])))
      .$if(!!filter.skus, (qb) => qb.where('prices.sku', 'in', filter.skus));
  }

  async findAll(platformId: number, filter: FilterPriceDto) {
    return this.queryFilter(platformId, filter)
      .selectAll('prices')
      .select([
        'suppliers.name as supplierName',
        'suppliers.id as supplierId',
        sql<number>`
        CAST(
          ROUND(
            COALESCE(prices.price, 0) / (1 + COALESCE(prices.vat_rate, 0)::DECIMAL)
          )
        AS FLOAT)`.as('price'),
        'prices.price as priceAfterVat',
      ])
      .$if(!!filter.pageSize, (qb) => qb.limit(filter.pageSize))
      .$if(!!filter.page, (qb) => qb.offset(filter.pageSize * (filter.page - 1)))
      .$if(filter.sortBy === 'product' && !!filter.sortDirection, (qb) =>
        qb.orderBy('productName', filter.sortDirection as OrderByDirectionExpression))
      .$if(filter.sortBy === 'supplier' && !!filter.sortDirection, (qb) =>
        qb.orderBy('supplierName', filter.sortDirection as OrderByDirectionExpression))
      .$if(filter.sortBy === 'price' && !!filter.sortDirection, (qb) =>
        qb.orderBy(
          sql`CAST(
            ROUND(
              COALESCE(prices.price, 0) / (1 + COALESCE(prices.vat_rate, 0)::DECIMAL)
            )
          AS FLOAT)`,
          filter.sortDirection as OrderByDirectionExpression,
        ))
      .$if(filter.sortBy === 'priceAfterVat' && !!filter.sortDirection, (qb) =>
        qb.orderBy('priceAfterVat', filter.sortDirection as OrderByDirectionExpression))
      .$if(filter.sortBy === 'vat' && !!filter.sortDirection, (qb) =>
        qb.orderBy('vatRate', filter.sortDirection as OrderByDirectionExpression))
      .$if(filter.sortBy === 'createdAt' && !!filter.sortDirection, (qb) =>
        qb.orderBy('createdAt', filter.sortDirection as OrderByDirectionExpression))
      .execute();
  }

  async count(platformId: number, filter: FilterPriceDto) {
    return this.queryFilter(platformId, filter)
      .select(({ fn }) =>
        fn.count('prices.id').as('count'))
      .executeTakeFirstOrThrow();
  }

  async overlappingPriceIds(
    platformId: number,
    supplierId: number,
    productId: number,
    start: Date,
    end?: Date,
    priceIds?: number[],
  ) {
    const whereCondition: Prisma.PurchasingServicePriceWhereInput = {
      platformId,
      supplierId,
      productId,
      OR: [
        {
          end: null,
          start: { lte: end || start },
        },
        ...(end ? [
          {
            AND: [
              { start: { lte: end } },
              { end: { gte: start } },
            ],
          },
        ] : [
          { end: null },
          { end: { gte: start } },
        ]),
      ],
    };

    if (priceIds && priceIds.length) {
      whereCondition.id = { in: priceIds };
    }

    return this.prismaService.purchasingServicePrice.findMany({
      select: {
        id: true,
      },
      where: whereCondition,
    });
  }

  async createWithStrictMode(
    data: Prisma.PurchasingServicePriceUncheckedCreateInput,
  ) {
    return this.prismaService.purchasingServicePrice.create({
      data,
    });
  }

  async createWithOverrideMode(
    data: Prisma.PurchasingServicePriceUncheckedCreateInput,
    overlappingPriceIds: number[],
  ) {
    const overlappingPrice = await this.prismaService.purchasingServicePrice.findMany({
      where: {
        id: { in: overlappingPriceIds },
      },
    });

    return this.prismaService.$transaction(async (trx: PrismaService) => {
      await trx.purchasingServicePrice.updateMany({
        data: {
          isActive: false,
        },
        where: { id: { in: overlappingPriceIds } },
      });

      if (data.start > moment().tz(TIMEZONE_VN).startOf('day').toDate()) {
        const productPriceHaveDateRageToStartOfNewProductPrice = overlappingPrice
          .find((item) => (item.end > data.start || item.end === null) && item.start < data.start);

        if (productPriceHaveDateRageToStartOfNewProductPrice) {
          await trx.purchasingServicePrice.update({
            data: {
              end: moment(data.start).tz(TIMEZONE_VN).endOf('day').subtract(1, 'days')
                .toDate(),
              isActive: true,
            },
            where: { id: productPriceHaveDateRageToStartOfNewProductPrice.id },
          });
        }
      }
      return trx.purchasingServicePrice.create({
        data,
      });
    });
  }

  async toggleActive(platformId: number, ids: number[], isActive: boolean, mode: 'override' | 'strict') {
    return this.prismaService.$transaction(async (trx: PrismaService) => {
      if (isActive === true) {
        const prices = await trx.purchasingServicePrice.findMany({
          where: {
            id: { in: ids },
            isActive: false,
            platformId,
          },
        });

        const overlappingProductPriceIdsStore = [] as number[];
        // eslint-disable-next-line no-restricted-syntax
        for (const price of prices) {
          const overlappingProductPriceIds = (await this.overlappingPriceIds(
            price.platformId,
            price.supplierId,
            price.productId,
            price.start,
            price.end,
          )).map((item) => item.id);

          if (!!overlappingProductPriceIds && overlappingProductPriceIds.length > 0) {
            if (mode === 'strict') {
              throw new BaseException(Errors.PURCHASING.PRICE.PRICE_OVERLAPPING);
            }

            overlappingProductPriceIdsStore.push(...overlappingProductPriceIds);
          }
        }

        if (overlappingProductPriceIdsStore.length > 0) {
          await trx.purchasingServicePrice.updateMany({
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

      return trx.purchasingServicePrice.updateMany({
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

  async getPriceByProductSkuAndSupplierId(
    platformId: number,
    items: Array<{ sku: string; supplierId: number }>,
  ) {
    return this.prismaService.kysely
      .selectFrom('purchasingServicePrices as prices')
      .where('prices.platformId', '=', platformId)
      .where((eb) =>
        eb.or(
          items.map((item) =>
            eb.and([
              eb('prices.sku', '=', item.sku),
              eb('prices.supplierId', '=', item.supplierId),
            ])),
        ))
      .where('prices.isActive', '=', true)
      .selectAll('prices')
      .execute();
  }

  async findOne(platformId: number, id: number, include?: Prisma.PurchasingServicePriceInclude) {
    return this.prismaService.purchasingServicePrice.findUnique({
      where: { id, platformId },
      include,
    });
  }

  async findByIds(platformId: number, ids: number[], include?: Prisma.PurchasingServicePriceInclude) {
    return this.prismaService.purchasingServicePrice.findMany({
      where: { id: { in: ids }, platformId },
      include,
    });
  }

  async getForTemplate(platformId: number) {
    return this.queryFilter(platformId, {} as FilterPriceDto)
      .selectAll('prices')
      .select([
        'suppliers.id as supplierId',
        'suppliers.name as supplierName',
      ])
      .limit(COMMON_CONSTANT.DEFAULT_LIMIT_RECORD)
      .execute();
  }

  async export(platformId: number, filter: FilterPriceDto, limit: number, offset: number) {
    return this.queryFilter(platformId, filter)
      .selectAll('prices')
      .select([
        'suppliers.name as supplierName',
        'suppliers.id as supplierId',
        sql<number>`
        CAST(
          ROUND(
            COALESCE(prices.price, 0) / (1 + COALESCE(prices.vat_rate, 0)::DECIMAL)
          )
        AS FLOAT)`.as('priceAfterVat'),
      ])
      .$if(!!limit, (qb) => qb.limit(limit))
      .$if(!!offset, (qb) => qb.offset(offset))
      .$if(filter.sortBy === 'product' && !!filter.sortDirection, (qb) =>
        qb.orderBy('productName', filter.sortDirection as OrderByDirectionExpression))
      .$if(filter.sortBy === 'supplier' && !!filter.sortDirection, (qb) =>
        qb.orderBy('supplierName', filter.sortDirection as OrderByDirectionExpression))
      .$if(filter.sortBy === 'price' && !!filter.sortDirection, (qb) =>
        qb.orderBy(
          sql`CAST(
            ROUND(
              COALESCE(prices.price, 0) / (1 + COALESCE(prices.vat_rate, 0)::DECIMAL)
            )
          AS FLOAT)`,
          filter.sortDirection as OrderByDirectionExpression,
        ))
      .$if(filter.sortBy === 'priceAfterVat' && !!filter.sortDirection, (qb) =>
        qb.orderBy('priceAfterVat', filter.sortDirection as OrderByDirectionExpression))
      .$if(filter.sortBy === 'vat' && !!filter.sortDirection, (qb) =>
        qb.orderBy('vatRate', filter.sortDirection as OrderByDirectionExpression))
      .$if(filter.sortBy === 'createdAt' && !!filter.sortDirection, (qb) =>
        qb.orderBy('createdAt', filter.sortDirection as OrderByDirectionExpression))
      .execute();
  }

  async findApplicablePrice(platformId: number, filter: FilterPriceDto) {
    const start = moment().tz(TIMEZONE_VN).startOf('days').toDate();
    const end = moment().tz(TIMEZONE_VN).endOf('days').toDate();

    return this.prismaService.kysely
      .selectFrom('purchasingServicePrices as prices')
      .where('prices.platformId', '=', platformId)
      .leftJoin('purchasingServiceSuppliers as suppliers', 'prices.supplierId', 'suppliers.id')
      .$if(!!filter.supplierIds, (qb) => qb.where('prices.supplierId', 'in', filter.supplierIds))
      .where((eb) => eb.or([
        eb.and([
          eb('prices.isActive', '=', true),
          eb('prices.end', 'is', null),
          eb('prices.start', '<', end),
        ]),
        eb.and([
          eb('prices.isActive', '=', true),
          eb('prices.end', '>=', end),
          eb('prices.start', '<=', start),
        ]),
      ]))
      .$if(!!filter.search, (qb) =>
        qb.where((eb) => eb.or([
          eb('prices.productName', 'ilike', `%${filter.search}%`),
          eb('prices.sku', 'ilike', `%${filter.search}%`),
        ])))
      .$if(!!filter.skus, (qb) => qb.where('prices.sku', 'in', filter.skus))
      .selectAll('prices')
      .select([
        'suppliers.name as supplierName',
        'suppliers.id as supplierId',
        sql<number>`
         CAST(
           COALESCE(prices.price, 0) / (1 + COALESCE(prices.vat_rate, 0)::DECIMAL) 
         AS FLOAT)`.as('price'),
        'prices.price as priceAfterVat',
      ])
      .$if(!!filter.pageSize, (qb) => qb.limit(filter.pageSize))
      .$if(!!filter.page, (qb) => qb.offset(filter.pageSize * (filter.page - 1)))
      .execute();
  }

  async findPricesBySkus(platformId: number, skus: string[]) {
    return this.prismaService.purchasingServicePrice.findMany({
      where: {
        platformId,
        sku: { in: skus },
        isActive: true,
      },
    });
  }
}
