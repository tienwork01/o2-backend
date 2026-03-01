import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { OrderByDirectionExpression } from 'kysely';

import { COMMON_CONSTANT } from '@n-constants';
import { PrismaReplicaService } from '@n-database/prisma/prisma-replica.service';
import { CreateCommissionParams } from './dto/create-commission.dto';
import { FilterCommissionParams } from './dto/filter-commission.dto';

@Injectable()
export class CommissionRepository {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly prismaReplicaService: PrismaReplicaService,
  ) { }

  private queryFilter(platformId: number, filter: FilterCommissionParams, isExport: boolean = false) {
    const prisma = isExport ? this.prismaReplicaService : this.prismaService;

    return prisma.kysely
      .selectFrom('productServiceCommissions as commissions')
      .leftJoin('productServiceProducts as products', 'products.id', 'commissions.productId')
      .leftJoin('productServiceCategories as uoms', 'uoms.id', 'products.uomId')
      .leftJoin('productServiceCategories as titles', 'titles.id', 'commissions.titleId')
      .leftJoin('productServiceCommissionTypes as commissionTypes', 'commissionTypes.id', 'commissions.typeId')
      .where('commissions.platformId', '=', platformId)
      // Filter by isActive
      .$if(filter?.isActive !== undefined, (qb) =>
        qb.where('commissions.isActive', '=', filter.isActive))
      // Filter by titleIds
      .$if(!!filter.titleIds, (qb) =>
        qb.where('commissions.titleId', 'in', filter.titleIds))
      // Filter by typeId
      .$if(!!filter.typeIds, (qb) =>
        qb.where('commissions.typeId', 'in', filter.typeIds))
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
              eb('commissions.end', 'is', null),
              eb('commissions.start', '<', filter.end),
            ]),
            eb.and([
              eb('commissions.end', '<=', filter.end),
              eb('commissions.end', '>=', filter.start),
            ]),
            eb.and([
              eb('commissions.start', '>=', filter.start),
              eb('commissions.start', '<=', filter.end),
            ]),
            eb.and([
              eb('commissions.start', '<=', filter.start),
              eb('commissions.end', '>=', filter.end),
            ]),
          ])))
      // Filter by createdAt
      .$if(!!filter.createdFrom, (qb) =>
        qb.where('commissions.createdAt', '>=', filter.createdFrom))
      .$if(!!filter.createdTo, (qb) =>
        qb.where('commissions.createdAt', '<=', filter.createdTo));
  }

  findAll(platformId: number, filter: FilterCommissionParams, isExport: boolean = false) {
    return this.queryFilter(platformId, filter, isExport)
      .selectAll('commissions')
      .select([
        'products.name as productName',
        'products.sku as productSku',
        'uoms.name as uomName',
        'titles.name as titleName',
        'titles.color as titleColor',
        'commissionTypes.name as commissionTypeName',
        'commissionTypes.color as commissionTypeColor',
      ])
      .$if(!!filter.pageSize, (qb) =>
        qb.limit(filter.pageSize))
      .$if(!!filter.page, (qb) =>
        qb.offset(filter.pageSize * (filter.page - 1)))
      // Sort
      .$if(filter.sortBy === 'name' && !!filter.sortDirection, (qb) =>
        qb.orderBy('productName', filter.sortDirection as OrderByDirectionExpression))
      .$if(filter.sortBy === 'commissionType' && !!filter.sortDirection, (qb) =>
        qb.orderBy('commissionTypeName', filter.sortDirection as OrderByDirectionExpression))
      .$if(filter.sortBy === 'title' && !!filter.sortDirection, (qb) =>
        qb.orderBy('titleName', filter.sortDirection as OrderByDirectionExpression))
      .$if(!filter.sortBy && !filter.sortDirection, (qb) =>
        qb.orderBy('createdAt', 'desc'))
      .execute();
  }

  async count(platformId: number, filter: FilterCommissionParams) {
    return this.queryFilter(platformId, filter)
      .select(({ fn }) =>
        fn.count<number>('commissions.id').as('count'))
      .executeTakeFirstOrThrow();
  }

  async findOne(platformId: number, id: number) {
    const result = await this.queryFilter(platformId, {} as FilterCommissionParams)
      .selectAll('commissions')
      .select([
        'products.name as productName',
        'products.sku as productSku',
        'products.imageUrl as productImageUrl',
        'uoms.name as uomName',
        'titles.name as titleName',
        'titles.color as titleColor',
        'commissionTypes.name as commissionTypeName',
        'commissionTypes.color as commissionTypeColor',
      ])
      .where('commissions.id', '=', id)
      .executeTakeFirst();
    return result;
  }

  create(platformId: number, data: CreateCommissionParams) {
    return this.prismaService.productServiceCommission.create({
      data: {
        platformId,
        typeId: data.typeId,
        titleId: data.titleId,
        productId: data.productId,
        commissionRate: data.commissionRate,
        commissionCash: data.commissionCash,
        start: data.start,
        end: data.end,
        creatorId: data.creatorId,
        creatorName: data.creatorName,
      },
    });
  }

  async getCommissionOverlapIds(
    platformId: number,
    titleId: number,
    typeId: number,
    productId: number,
    start: Date,
    end?: Date,
  ) {
    const whereCondition: Prisma.ProductServiceCommissionWhereInput = {
      platformId,
      titleId,
      typeId,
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

    return this.prismaService.productServiceCommission.findMany({
      where: whereCondition,
      select: {
        id: true,
      },
    });
  }

  async toggleActive(platformId: number, ids: number[], isActive: boolean) {
    return this.prismaService.productServiceCommission.updateMany({
      where: {
        id: { in: ids },
        platformId,
      },
      data: {
        isActive,
      },
    });
  }

  async getForTemplate(platformId: number) {
    return this.queryFilter(platformId, {} as FilterCommissionParams)
      .selectAll('commissions')
      .select([
        'products.name as productName',
        'products.sku as productSku',
        'commissionTypes.name as typeName',
        'titles.name as titleName',
      ])
      .limit(COMMON_CONSTANT.DEFAULT_LIMIT_RECORD)
      .execute();
  }
}
