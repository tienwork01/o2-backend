import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { OrderByDirectionExpression } from 'kysely';

import { COMMON_CONSTANT } from '@n-constants';
import { PrismaService } from '@n-database/prisma/prisma.service';
import moment from 'moment-timezone';
import { PrismaReplicaService } from '@n-database/prisma/prisma-replica.service';
import { CreateLoyaltyPointParams } from './dto/create-loyalty-point.dto';
import { FilterLoyaltyPointParams } from './dto/filter-loyalty-point.dto';

@Injectable()
export class LoyaltyPointRepository {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly prismaReplicaService: PrismaReplicaService,
  ) { }

  private queryFilter(platformId: number, filter: FilterLoyaltyPointParams, isExport: boolean = false) {
    const prisma = isExport ? this.prismaReplicaService : this.prismaService;
    return prisma.kysely
      .selectFrom('productServiceLoyaltyPoints as loyaltyPoints')
      .leftJoin('productServiceProducts as products', 'products.id', 'loyaltyPoints.productId')
      .leftJoin('productServiceCategories as uoms', 'uoms.id', 'products.uomId')
      .leftJoin('productServiceTiers as tiers', 'tiers.id', 'loyaltyPoints.tierId')
      .where('loyaltyPoints.platformId', '=', platformId)
      // Filter by isActive
      .$if(filter?.isActive !== undefined, (qb) =>
        qb.where('loyaltyPoints.isActive', '=', filter.isActive))
      // Filter by tierIds
      .$if(!!filter.tierIds, (qb) =>
        qb.where('loyaltyPoints.tierId', 'in', filter.tierIds))
      // Filter by name or sku
      .$if(!!filter.search, (qb) =>
        qb.where((eb) => eb.or([
          eb('products.name', 'ilike', `%${filter.search}%`),
          eb('products.sku', 'ilike', `%${filter.search}%`),
        ])))
      // Filter by time application
      .$if(!!filter.start && !!filter.end, (qb) =>
        qb.where((eb) =>
          eb.or([
            eb.and([
              eb('loyaltyPoints.end', 'is', null),
              eb('loyaltyPoints.start', '<', filter.end),
            ]),
            eb.and([
              eb('loyaltyPoints.end', '<=', filter.end),
              eb('loyaltyPoints.end', '>=', filter.start),
            ]),
            eb.and([
              eb('loyaltyPoints.start', '>=', filter.start),
              eb('loyaltyPoints.start', '<=', filter.end),
            ]),
            eb.and([
              eb('loyaltyPoints.start', '<=', filter.start),
              eb('loyaltyPoints.end', '>=', filter.end),
            ]),
          ])))
      // Filter by createdAt
      .$if(!!filter.createdFrom, (qb) =>
        qb.where('loyaltyPoints.createdAt', '>=', filter.createdFrom))
      .$if(!!filter.createdTo, (qb) =>
        qb.where('loyaltyPoints.createdAt', '<=', filter.createdTo));
  }

  findAll(platformId: number, filter: FilterLoyaltyPointParams, isExport: boolean = false) {
    return this.queryFilter(platformId, filter, isExport)
      .selectAll('loyaltyPoints')
      .select([
        'products.name as productName',
        'products.sku as productSku',
        'uoms.name as uomName',
        'tiers.name as tierName',
        'tiers.color as tierColor',
      ])
      .$if(!!filter.pageSize, (qb) =>
        qb.limit(filter.pageSize))
      .$if(!!filter.page, (qb) =>
        qb.offset(filter.pageSize * (filter.page - 1)))
      // Sort
      .$if(filter.sortBy === 'name' && !!filter.sortDirection, (qb) =>
        qb.orderBy('productName', filter.sortDirection as OrderByDirectionExpression))
      .$if(filter.sortBy === 'tier' && !!filter.sortDirection, (qb) =>
        qb.orderBy('tierName', filter.sortDirection as OrderByDirectionExpression))
      .$if(!filter.sortBy && !filter.sortDirection, (qb) =>
        qb.orderBy('createdAt', 'desc'))
      .execute();
  }

  async count(platformId: number, filter: FilterLoyaltyPointParams) {
    return this.queryFilter(platformId, filter)
      .select(({ fn }) =>
        fn.count<number>('loyaltyPoints.id').as('count'))
      .executeTakeFirstOrThrow();
  }

  async findOne(platformId: number, id: number) {
    const result = await this.queryFilter(platformId, {} as FilterLoyaltyPointParams)
      .selectAll('loyaltyPoints')
      .select([
        'products.name as productName',
        'products.sku as productSku',
        'products.imageUrl as productImageUrl',
        'uoms.name as uomName',
        'tiers.name as tierName',
        'tiers.color as tierColor',
      ])
      .where('loyaltyPoints.id', '=', id)
      .executeTakeFirst();
    return result;
  }

  async findByProductIds(platformId: number, productIds: number[], tierId: number) {
    return this.prismaService.productServiceLoyaltyPoint.findMany({
      where: {
        platformId,
        tierId,
        productId: {
          in: productIds,
        },
        start: {
          lte: moment().utcOffset(7).endOf('day').toDate(),
        },
        OR: [
          {
            end: null,
          },
          {
            end: {
              gte: moment().utcOffset(7).startOf('day').toDate(),
            },
          },
        ],
      },
    });
  }

  async getListProductEarningRate(platformId: number, productIds: number[], tierId: number) {
    return this.prismaService.productServiceLoyaltyPoint.findMany({
      where: {
        platformId,
        tierId,
        productId: {
          in: productIds,
        },
        start: {
          lte: moment().utcOffset(7).endOf('day').toDate(),
        },
        OR: [
          {
            end: null,
          },
          {
            end: {
              gte: moment().utcOffset(7).startOf('day').toDate(),
            },
          },
        ],
      },
    });
  }

  async getLoyaltyPointOverlap(platformId: number, tierId: number, productId: number, start: Date, end?: Date) {
    const whereCondition: Prisma.ProductServiceLoyaltyPointWhereInput = {
      platformId,
      tierId,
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

    return this.prismaService.productServiceLoyaltyPoint.findFirst({
      where: whereCondition,
    });
  }

  async toggleActive(platformId: number, id: number, isActive: boolean) {
    return this.prismaService.productServiceLoyaltyPoint.update({
      where: {
        platformId,
        id,
      },
      data: {
        isActive,
      },
    });
  }

  create(platformId: number, data: CreateLoyaltyPointParams) {
    return this.prismaService.productServiceLoyaltyPoint.create({
      data: {
        platformId,
        tierId: data.tierId,
        productId: data.productId,
        earningRate: data.earningRate,
        start: data.start,
        end: data.end,
        creatorId: data.creatorId,
        creatorName: data.creatorName,
      },
    });
  }

  async getForTemplate(platformId: number) {
    return this.queryFilter(platformId, {} as FilterLoyaltyPointParams)
      .selectAll('loyaltyPoints')
      .select([
        'products.name as productName',
        'products.sku as productSku',
        'tiers.name as tierName',
      ])
      .limit(COMMON_CONSTANT.DEFAULT_LIMIT_RECORD)
      .execute();
  }
}
