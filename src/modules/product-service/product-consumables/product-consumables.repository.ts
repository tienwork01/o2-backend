import { Injectable } from '@nestjs/common';
import { PrismaReplicaService } from '@n-database/prisma/prisma-replica.service';
import { jsonArrayFrom } from 'kysely/helpers/postgres';
import { sql } from 'kysely';
import { FilterProductConsumablesDto, FilterProductConsumablesWithPaginationDto } from './dto/filter-product-consumables.dto';

@Injectable()
export class ProductConsumablesRepository {
  constructor(
    private readonly prismaReplicaService: PrismaReplicaService,
  ) { }

  private selectConsumableItems(eb: any) {
    return jsonArrayFrom(
      eb.selectFrom('productServiceProductConsumableItems as consumableItems')
        .leftJoin('productServiceConsumableTypes as consumableTypes', 'consumableTypes.id', 'consumableItems.consumableTypeId')
        .leftJoin('productServiceCategories as consumerUnits', 'consumerUnits.id', 'consumableTypes.consumerUnitId')
        .select([
          'consumableItems.id as id',
          'consumableItems.quantity as quantity',
          'consumableItems.isActive as isActive',
          'consumableItems.createdAt as createdAt',
          'consumableItems.updatedAt as updatedAt',
          'consumableTypes.id as consumableTypeId',
          'consumableTypes.name as consumableTypeName',
          'consumableTypes.formula as consumableTypeFormula',
          'consumableTypes.quantityPerCustomer as consumableTypequantityPerCustomer',
          'consumerUnits.id as consumerUnitId',
          'consumerUnits.name as consumerUnitName',
        ])
        .whereRef('consumableItems.consumableId', '=', sql`consumables.id`),
    ).as('items');
  }

  queryFilter(platformId: number, filter: FilterProductConsumablesWithPaginationDto) {
    const query = this.prismaReplicaService.kysely
      .selectFrom('productServiceProductConsumables as consumables')
      .leftJoin('productServiceProducts as products', 'products.id', 'consumables.productId')
      .where('consumables.platformId', '=', platformId)
      .where('products.isActive', '=', true)
      .$if(!!filter.consumableTypeIds && filter?.consumableTypeIds?.length > 0, (qb) =>
        qb.where((eb) =>
          eb.exists(
            this.prismaReplicaService.kysely
              .selectFrom('productServiceProductConsumableItems as consumableItems')
              .whereRef('consumableItems.consumableId', '=', sql`consumables.id`)
              .where('consumableItems.consumableTypeId', 'in', filter.consumableTypeIds),
          )))
      .$if(!!filter.startDate && !!filter.endDate, (qb) =>
        qb.where((eb) =>
          eb.or([
            eb.and([
              eb('consumables.endDate', 'is', null),
              eb('consumables.startDate', '<', filter.endDate),
            ]),
            eb.and([
              eb('consumables.endDate', '<=', filter.endDate),
              eb('consumables.endDate', '>=', filter.startDate),
            ]),
            eb.and([
              eb('consumables.startDate', '>=', filter.startDate),
              eb('consumables.startDate', '<=', filter.endDate),
            ]),
            eb.and([
              eb('consumables.startDate', '<=', filter.startDate),
              eb('consumables.endDate', '>=', filter.endDate),
            ]),
          ])))
      .$if(!!filter.search, (qb) =>
        qb.where((eb) => eb.or([
          eb('products.name', 'ilike', `%${filter.search}%`),
          eb('products.sku', 'ilike', `%${filter.search}%`),
        ])))
      .$if(filter?.isActive !== undefined, (qb) =>
        qb.where('consumables.isActive', '=', filter.isActive));

    return query;
  }

  async findAll(platformId: number, filter: FilterProductConsumablesWithPaginationDto) {
    return this.queryFilter(platformId, filter)
      .leftJoin('productServiceCategories as uom', 'uom.id', 'products.uomId')
      .select([
        'consumables.id as id',
        'products.id as productId',
        'products.name as productName',
        'products.sku as productSku',
        'uom.id as uomId',
        'uom.name as uomName',
        'consumables.startDate as startDate',
        'consumables.endDate as endDate',
        'consumables.isActive as isActive',
        'consumables.createdAt as createdAt',
        'consumables.updatedAt as updatedAt',
      ])
      .select((eb) => [
        this.selectConsumableItems(eb),
      ])
      .$if(!!filter.pageSize, (qb) =>
        qb.limit(filter.pageSize))
      .$if(!!filter.page, (qb) =>
        qb.offset(filter.pageSize * (filter.page - 1)))
      .orderBy('consumables.createdAt', 'desc')

      .execute();
  }

  async count(platformId: number, filter: FilterProductConsumablesDto) {
    return this.queryFilter(platformId, filter)
      .select(({ fn }) =>
        fn.count('consumables.id').as('count'))
      .executeTakeFirstOrThrow();
  }
}
