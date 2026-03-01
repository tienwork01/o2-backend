import { Injectable } from '@nestjs/common';
import { PrismaReplicaService } from '@n-database/prisma/prisma-replica.service';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { jsonArrayFrom } from 'kysely/helpers/postgres';
import { sql } from 'kysely';
import { Prisma } from '@prisma/client';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import moment from 'moment';
import { allRecordsCondition } from '@n-utils';
import { FilterSpecialConsumablesParams } from './dto/filter-special-consumables.dto';

@Injectable()
export class SpecialConsumablesRepository {
  constructor(
    private readonly prismaReplicaService: PrismaReplicaService,
    private readonly prismaService: PrismaService,
  ) { }

  private selectConsumableItems(eb: any) {
    return jsonArrayFrom(
      eb.selectFrom('productServiceSpecialConsumableItems as consumableItems')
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
          'consumableTypes.quantityPerCustomer as consumableTypeQuantityPerCustomer',
          'consumerUnits.id as consumerUnitId',
          'consumerUnits.name as consumerUnitName',
        ])
        .where('consumableItems.quantity', '>', 0)
        .whereRef('consumableItems.specialConsumableGroupId', '=', sql`special_consumables.id`),
    ).as('items');
  }

  private selectConsumableProducts(eb: any) {
    return jsonArrayFrom(
      eb.selectFrom('productServiceSpecialConsumableProducts as consumableProducts')
        .leftJoin('productServiceProducts as products', 'products.id', 'consumableProducts.productId')
        .select([
          'consumableProducts.id as id',
          'products.id as productId',
          'products.name as productName',
          'products.sku as productSku',
        ])
        .whereRef('consumableProducts.specialConsumableGroupId', '=', sql`special_consumables.id`),
    ).as('products');
  }

  queryFilter(platformId: number, filter: FilterSpecialConsumablesParams) {
    const query = this.prismaReplicaService.kysely
      .selectFrom('productServiceSpecialConsumableGroups as specialConsumables')
      .where('specialConsumables.platformId', '=', platformId)
      .$if(!!filter.consumableTypeIds && filter?.consumableTypeIds?.length > 0, (qb) =>
        qb.where((eb) =>
          eb.exists(
            this.prismaReplicaService.kysely
              .selectFrom('productServiceSpecialConsumableItems as specialConsumableItems')
              .whereRef('specialConsumableItems.specialConsumableGroupId', '=', sql`special_consumables.id`)
              .where('specialConsumableItems.consumableTypeId', 'in', filter.consumableTypeIds),
          )))
      .$if(!!filter.startDate && !!filter.endDate, (qb) =>
        qb.where((eb) =>
          eb.or([
            eb.and([
              eb('specialConsumables.endDate', 'is', null),
              eb('specialConsumables.startDate', '<', filter.endDate),
            ]),
            eb.and([
              eb('specialConsumables.endDate', '<=', filter.endDate),
              eb('specialConsumables.endDate', '>=', filter.startDate),
            ]),
            eb.and([
              eb('specialConsumables.startDate', '>=', filter.startDate),
              eb('specialConsumables.startDate', '<=', filter.endDate),
            ]),
            eb.and([
              eb('specialConsumables.startDate', '<=', filter.startDate),
              eb('specialConsumables.endDate', '>=', filter.endDate),
            ]),
          ])))
      .$if(!!filter.search, (qb) =>
        qb.where((eb) =>
          eb.or([
            eb.exists(
              this.prismaReplicaService.kysely
                .selectFrom('productServiceSpecialConsumableProducts as products')
                .whereRef('products.specialConsumableGroupId', '=', sql`special_consumables.id`)
                .leftJoin('productServiceProducts as product', 'product.id', 'products.productId')
                .where((eb1) =>
                  eb1.or([
                    eb1('product.name', 'ilike', `%${filter.search}%`),
                    eb1('product.sku', 'ilike', `%${filter.search}%`),
                  ])),
            ),
            eb.exists(
              this.prismaReplicaService.kysely
                .selectFrom('productServiceSpecialConsumableItems as items')
                .whereRef('items.specialConsumableGroupId', '=', sql`special_consumables.id`)
                .leftJoin('productServiceConsumableTypes as consumableTypes', 'consumableTypes.id', 'items.consumableTypeId')
                .where((eb1) =>
                  eb1.or([
                    eb1('consumableTypes.name', 'ilike', `%${filter.search}%`),
                  ])),
            ),
          ])))
      .$if(filter?.isActive !== undefined, (qb) =>
        qb.where('specialConsumables.isActive', '=', filter.isActive));

    return query;
  }

  async findAll(platformId: number, filter: FilterSpecialConsumablesParams) {
    return this.queryFilter(platformId, filter)
      .select([
        'specialConsumables.id as id',
        'specialConsumables.startDate as startDate',
        'specialConsumables.endDate as endDate',
        'specialConsumables.isActive as isActive',
        'specialConsumables.createdAt as createdAt',
        'specialConsumables.updatedAt as updatedAt',
      ])
      .select((eb) => [
        this.selectConsumableItems(eb),
        this.selectConsumableProducts(eb),
      ])
      .$if(!!filter.pageSize, (qb) =>
        qb.limit(filter.pageSize))
      .$if(!!filter.page, (qb) =>
        qb.offset(filter.pageSize * (filter.page - 1)))
      .orderBy('specialConsumables.id', 'desc')
      .execute();
  }

  async count(platformId: number, filter: FilterSpecialConsumablesParams) {
    return this.queryFilter(platformId, filter)
      .select(({ fn }) =>
        fn.count('specialConsumables.id').as('count'))
      .executeTakeFirstOrThrow();
  }

  async findById(platformId: number, id: number, include?: Prisma.ProductServiceSpecialConsumableGroupInclude) {
    return this.prismaReplicaService.productServiceSpecialConsumableGroup.findFirst({
      where: {
        platformId,
        id,
        ...allRecordsCondition,
      },
      include,
    });
  }

  async getDetailById(platformId: number, id: number) {
    return this.prismaReplicaService.kysely.selectFrom('productServiceSpecialConsumableGroups as specialConsumables')
      .where('specialConsumables.platformId', '=', platformId)
      .where('specialConsumables.id', '=', id)
      .select([
        'specialConsumables.id as id',
        'specialConsumables.startDate as startDate',
        'specialConsumables.endDate as endDate',
        'specialConsumables.isActive as isActive',
        'specialConsumables.createdAt as createdAt',
        'specialConsumables.updatedAt as updatedAt',
      ])
      .select((eb) => [
        this.selectConsumableItems(eb),
        jsonArrayFrom(
          eb.selectFrom('productServiceSpecialConsumableProducts as consumableProducts')
            .leftJoin('productServiceProducts as products', 'products.id', 'consumableProducts.productId')
            .select([
              'consumableProducts.id as id',
              'products.id as productId',
              'products.name as productName',
              'products.sku as productSku',
            ])
            .select((eb1) => jsonArrayFrom(
              eb1.selectFrom('productServiceProductConsumables as productConsumables')
                .select([
                  'productConsumables.id as id',
                  'productConsumables.startDate as startDate',
                  'productConsumables.endDate as endDate',
                  'productConsumables.isActive as isActive',
                ])
                .select((eb3) => jsonArrayFrom(
                  eb3.selectFrom('productServiceProductConsumableItems as items')
                    .leftJoin('productServiceConsumableTypes as consumableTypes', 'consumableTypes.id', 'items.consumableTypeId')
                    .leftJoin('productServiceCategories as consumerUnit', 'consumerUnit.id', 'consumableTypes.consumerUnitId')
                    .whereRef('items.consumableId', '=', sql`product_consumables.id`)
                    .select([
                      'items.id as id',
                      'items.quantity as quantity',
                      'consumableTypes.id as consumableTypeId',
                      'consumableTypes.name as consumableTypeName',
                      'consumableTypes.formula as consumableTypeFormula',
                      'consumableTypes.quantityPerCustomer as consumableTypeQuantityPerCustomer',
                      'consumerUnit.id as consumerUnitId',
                      'consumerUnit.name as consumerUnitName',
                    ]),
                ).as('items'))
                .whereRef('productConsumables.productId', '=', 'products.id'),

            ).as('consumables'))
            .whereRef('consumableProducts.specialConsumableGroupId', '=', sql`special_consumables.id`),
        ).as('products'),
      ])
      .executeTakeFirstOrThrow();
  }

  async findOverlappingSpecialConsumables(platformId: number, start: Date, end: Date, productIds: number[], id?: number) {
    return this.prismaReplicaService.productServiceSpecialConsumableGroup.findMany({
      where: {
        platformId,
        ...(id ? { id: { not: id } } : {}),
        OR: [
          {
            endDate: null,
          },
          // When filter.end has a value
          ...(end ? [{ startDate: { lte: end } }] : []), // the record's start <= filter.end
          // When filter.end is null
          ...(end ? [] : [{ endDate: { gte: start } }]), // the record's end >= filter.start
        ],
        products: {
          some: {
            productId: {
              in: productIds,
            },
          },
        },
      },
      include: {
        products: true,
      },
    });
  }

  async createOrUpdate(
    data: Prisma.ProductServiceSpecialConsumableGroupUncheckedCreateInput,
    overlappingIds: number[],
    id?: number,
  ) {
    const overlappingSpecialConsumables = await this.prismaService.productServiceSpecialConsumableGroup.findMany({
      where: {
        id: { in: overlappingIds },
      },
      include: {
        products: true,
        items: true,
      },
    });

    return this.prismaService.$transaction(async (trx: PrismaService) => {
      const newStartDate = moment(data.startDate).tz(TIMEZONE_VN).startOf('day').toDate();
      const newEndDate = data.endDate ? moment(data.endDate).tz(TIMEZONE_VN).endOf('day').toDate() : null;

      if (overlappingIds.length > 0) {
        const oldEndDate = moment(newStartDate).tz(TIMEZONE_VN).subtract(1, 'days').endOf('day')
          .toDate();

        // eslint-disable-next-line no-restricted-syntax
        for (const one of overlappingSpecialConsumables) {
          await trx.productServiceSpecialConsumableGroup.update({
            where: { id: one.id },
            data: {
              startDate: one.startDate < oldEndDate ? one.startDate : oldEndDate,
              endDate: oldEndDate,
            },
          });
        }

        // Cập nhật bộ cũ với `end = ngày trước bộ mới`
        await trx.productServiceSpecialConsumableGroup.updateMany({
          data: { endDate: oldEndDate },
          where: { id: { in: overlappingIds } },
        });

        if (newEndDate) {
          // Nếu bộ mới có endDate, tìm các bộ không có endDate hoặc endDate sau endDate
          // của bộ mới và tạo thêm cho những bộ này với startDate sau endDate của bộ mới
          const dataWithNewStartDate = overlappingSpecialConsumables.filter((one) => !one.endDate || (one.endDate > newEndDate && one.startDate <= newStartDate));
          const newStartAfterEnd = moment(newEndDate).tz(TIMEZONE_VN).add(1, 'days').startOf('day')
            .toDate();

          // eslint-disable-next-line no-restricted-syntax
          for (const one of dataWithNewStartDate) {
            await trx.productServiceSpecialConsumableGroup.create({
              data: {
                platformId: data.platformId,
                startDate: newStartAfterEnd,
                endDate: one.endDate,
                products: {
                  createMany: {
                    data: one.products.map((product) => ({
                      platformId: data.platformId,
                      productId: product.productId,
                    })),
                  },
                },
                items: {
                  createMany: {
                    data: one.items.map((item) => ({
                      platformId: data.platformId,
                      consumableTypeId: item.consumableTypeId,
                      quantity: item.quantity,
                    })),
                  },
                },
              },
            });
          }
        }
      }

      if (id) {
        await Promise.all([
          trx.productServiceSpecialConsumableProduct.deleteMany({
            where: {
              specialConsumableGroupId: id,
            },
          }),
          trx.productServiceSpecialConsumableItem.deleteMany({
            where: {
              specialConsumableGroupId: id,
            },
          }),
        ]);
        return trx.productServiceSpecialConsumableGroup.update({
          where: { id },
          data,
        });
      }

      return trx.productServiceSpecialConsumableGroup.create({ data });
    });
  }

  async updateStatus(platformId: number, id: number, status: boolean) {
    return this.prismaService.productServiceSpecialConsumableGroup.update({
      where: { id, platformId },
      data: { isActive: status },
    });
  }
}
