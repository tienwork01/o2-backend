import { PrismaService } from '@n-database/prisma/prisma.service';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { Injectable } from '@nestjs/common';
import { Prisma, WarehouseServiceCategory } from '@prisma/client';
import { OrderByDirectionExpression, sql } from 'kysely';
import { jsonArrayFrom } from 'kysely/helpers/postgres';
import { updateMultiLineQuantity } from '@n-utils';
import { ExportTypeNames, TEST_WAREHOUSE_IDS } from '@n-constants';
import { PrismaReplicaService } from '@n-database/prisma/prisma-replica.service';
import { FilterProductStockOptionParams } from './dto/filter-product-stock-option.dto';
import { FilterProductStockParams } from './dto/filter-product-stock.dto';
import { FilterProductStockSummaryParams } from './dto/filter-product-stock-summary.dto';

type UpdateQuantityValues =
  [platform_id: number, warehouse_id: number, product_id: number, quantity: number];

type FilterInventoryParams = {
  warehouseId?: number;
  productIds?: number[];
  skus: string[];
};

@Injectable()
export class ProductStockRepository {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly prismaReplicaService: PrismaReplicaService,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
  ) { }

  private queryFilter(platformId: number, filter: FilterProductStockParams, isExport: boolean = false) {
    const {
      search,
      warehouseIds,
      productIds,
      stockZoneIds,
    } = filter;

    const prisma = isExport ? this.prismaReplicaService : this.prismaService;
    // Define the CTE for export quantities
    const exportQuantitiesCTE = prisma.kysely
      .with('export_quantities', (qb) =>
        qb.selectFrom('warehouseServiceExportRequests as exportRequests')
          .innerJoin('warehouseServiceExportRequestItems as exportItems', 'exportRequests.id', 'exportItems.requestId')
          .select(({ fn }) => [
            'exportItems.productId as product_id',
            'exportRequests.warehouseId as warehouse_id',
            fn.sum(
              fn.coalesce(
                sql`(export_items.requested_quantity - export_items.exported_quantity)`.$castTo<number>(),
                sql<number>`0`,
              ),
            ).as('quantityToExport'),
          ])
          .where(() => sql`"export_requests"."status" = ANY(ARRAY['NEW', 'PARTIAL_OPEN']::"ExportRequestStatus"[])`)
          .where(
            'exportRequests.typeId',
            '=',
            (sub) => sub.selectFrom('warehouseServiceCategories')
              .select('id')
              .where('name', '=', ExportTypeNames.SALES_ORDER)
              .limit(1),
          )
          .where('exportRequests.isActive', '=', true)
          .groupBy(['exportItems.productId', 'exportRequests.warehouseId']))
      .selectFrom('warehouseServiceProductStocks as productStocks')
      .leftJoin('warehouseServiceCategories as warehouse', 'warehouse.id', 'productStocks.warehouseId')
      .where('productStocks.platformId', '=', platformId)
      .$if(!!warehouseIds && warehouseIds.length > 0, (qb) =>
        qb.where('productStocks.warehouseId', 'in', warehouseIds))
      .$if(!warehouseIds || warehouseIds.length === 0, (qb) =>
        qb.where('productStocks.warehouseId', 'not in', TEST_WAREHOUSE_IDS))
      .$if(!!productIds && productIds.length > 0, (qb) =>
        qb.where('productStocks.productId', 'in', productIds))
      .$if(!!filter.search, (qb) =>
        qb.where((eb) => eb.or([
          eb('productStocks.productName', 'ilike', `%${search}%`),
          eb('productStocks.sku', 'ilike', `%${search}%`),
          eb.exists(
            eb.selectFrom('warehouseServiceBarcodes as barcodes')
              .select('barcodes.barcode')
              .whereRef('barcodes.productId', '=', 'productStocks.productId')
              .where('barcodes.barcode', 'ilike', `%${search}%`),
          ),
        ])))

      .$if(!!filter.from || !!filter.to, (qb) =>
        qb.where((eb) =>
          eb.exists(
            eb.selectFrom('warehouseServiceBarcodeStocks as barcodeStocks')
              .leftJoin('warehouseServiceBarcodes as barcode', 'barcodeStocks.barcodeId', 'barcode.id')
              .whereRef('barcode.productId', '=', 'productStocks.productId')
              .whereRef('barcodeStocks.warehouseId', '=', 'productStocks.warehouseId')
              .$if(!!filter.from, (sub) => sub.where('barcode.expDate', '>=', filter.from))
              .$if(!!filter.to, (sub) => sub.where('barcode.expDate', '<=', filter.to)),
          )))
      .$if(!!stockZoneIds && stockZoneIds.length > 0, (qb) =>
        qb.where((eb) =>
          eb.exists(
            eb.selectFrom('warehouseServiceBarcodeStocks as barcodeStocks')
              .leftJoin('warehouseServiceBarcodes as barcode', 'barcodeStocks.barcodeId', 'barcode.id')
              .whereRef('barcode.productId', '=', 'productStocks.productId')
              .where('barcodeStocks.stockZoneId', 'in', stockZoneIds)
              .where('productStocks.warehouseId', 'in', warehouseIds),
          )));

    return exportQuantitiesCTE;
  }

  async findAll(platformId: number, filter: FilterProductStockParams) {
    const {
      page,
      pageSize,
      sortBy,
      sortDirection,
      stockZoneIds,
    } = filter;

    return this.queryFilter(platformId, filter)
      .select([
        'productStocks.id',
        'productStocks.productId',
        'productStocks.uomId',
        'productStocks.uomName',
        'productStocks.productName',
        'productStocks.sku',
        'productStocks.warehouseId',
        'productStocks.createdAt',
        'warehouse.name as warehouseName',
        'warehouse.color as warehouseColor',
      ])
      .leftJoin('export_quantities as eq', (join) =>
        join.onRef('eq.product_id', '=', 'productStocks.productId')
          .onRef('eq.warehouse_id', '=', 'productStocks.warehouseId'))
      .select([
        ({ eb, ref }) => eb.fn.coalesce(
          eb.selectFrom('warehouseServiceBarcodeStocks as barcodeStocks')
            .innerJoin('warehouseServiceBarcodes as barcodes', 'barcodes.id', 'barcodeStocks.barcodeId')
            .where('barcodes.productId', '=', ref('productStocks.productId'))
            .where('barcodeStocks.warehouseId', '=', ref('productStocks.warehouseId'))
            .$if(!!stockZoneIds && stockZoneIds.length > 0, (sub) => sub.where('barcodeStocks.stockZoneId', 'in', stockZoneIds))
            .$if(!!filter.from, (sub) => sub.where('barcodes.expDate', '>=', filter.from))
            .$if(!!filter.to, (sub) => sub.where('barcodes.expDate', '<=', filter.to))
            .select(({ fn }) => fn.sum('barcodeStocks.quantity').as('sum')),
          sql<number>`0`,
        ).as('physicalQuantity'),

        ({ eb, ref }) => eb.fn.coalesce(
          eb.selectFrom('warehouseServiceBarcodeStocks as barcodeStocks')
            .innerJoin('warehouseServiceBarcodes as barcodes', 'barcodes.id', 'barcodeStocks.barcodeId')
            .where('barcodes.productId', '=', ref('productStocks.productId'))
            .where('barcodeStocks.warehouseId', '=', ref('productStocks.warehouseId'))
            .innerJoin('warehouseServiceCategories as zone', 'zone.id', 'barcodeStocks.stockZoneId')
            .where(sql<boolean>`CAST(zone.metadata ->>'isSaleArea' AS BOOLEAN)`, '=', true)
            .$if(!!stockZoneIds && stockZoneIds.length > 0, (sub) => sub
              .where('barcodeStocks.stockZoneId', 'in', stockZoneIds))
            .$if(!!filter.from || !!filter.to, (sub1) => sub1
              .$if(!!filter.from, (sub2) => sub2.where('barcodes.expDate', '>=', filter.from))
              .$if(!!filter.to, (sub2) => sub2.where('barcodes.expDate', '<=', filter.to)))
            .select(({ fn }) => [
              fn.coalesce(
                sql<number>`sum("barcode_stocks"."quantity") - coalesce(eq.quantity_to_export, 0)`,
                sql<number>`0`,
              ).as('availableQuantity'),
            ]),
          sql<number>`0`,
        ).as('availableQuantity'),
      ])
      .groupBy([
        'productStocks.id',
        'productStocks.productId',
        'productStocks.productName',
        'productStocks.sku',
        'productStocks.warehouseId',
        'warehouse.name',
        'warehouse.color',
        'eq.quantityToExport',
        'productStocks.createdAt',
      ])
      // pagination
      .$if(!!pageSize, (qb) =>
        qb.limit(pageSize))
      .$if(!!page, (qb) =>
        qb.offset(pageSize * (page - 1)))
      // Sort
      .$if(sortBy === 'product' && !!sortDirection, (qb) =>
        qb.orderBy('productStocks.productName', sortDirection as OrderByDirectionExpression))
      .$if(sortBy === 'warehouse' && !!sortDirection, (qb) =>
        qb.orderBy('warehouse.name', sortDirection as OrderByDirectionExpression))
      .$if(sortBy === 'availableQuantity' && !!sortDirection, (qb) =>
        qb.orderBy('availableQuantity', sortDirection as OrderByDirectionExpression))
      .$if(sortBy === 'physicalQuantity' && !!sortDirection, (qb) =>
        qb.orderBy('physicalQuantity', sortDirection as OrderByDirectionExpression))
      .$if(!filter.sortBy && !filter.sortDirection, (qb) => qb.orderBy('productStocks.createdAt', 'desc'))
      .execute();
  }

  count(platformId: number, filter: FilterProductStockParams) {
    return this.queryFilter(platformId, filter)
      .select(({ fn }) => fn.countAll<number>().as('count'))
      .executeTakeFirstOrThrow();
  }

  countSummary(platformId: number, filter: FilterProductStockParams) {
    return this.queryFilter(platformId, filter)
      .select(() => sql<number>`count(distinct "product_stocks"."product_id")`.$castTo<number>().as('count'))
      .executeTakeFirstOrThrow();
  }

  async findSummary(platformId: number, filter: FilterProductStockSummaryParams, warehouses: WarehouseServiceCategory[]) {
    const {
      page,
      pageSize,
      sortBy,
      sortDirection,
      stockZoneIds,
    } = filter;

    return this.queryFilter(platformId, filter)
      .select([
        'productStocks.productId',
        'productStocks.uomId',
        'productStocks.uomName',
        'productStocks.productName',
        'productStocks.sku',
      ])
      .select(({ eb, ref }) => [
        ...warehouses.map((warehouse) =>
          eb.fn.coalesce(
            eb.selectFrom('warehouseServiceBarcodeStocks as barcodeStocks')
              .innerJoin('warehouseServiceBarcodes as barcodes', 'barcodes.id', 'barcodeStocks.barcodeId')
              .where('barcodes.productId', '=', ref('productStocks.productId'))
              .where('barcodeStocks.warehouseId', '=', warehouse.id)
              .$if(!!stockZoneIds && stockZoneIds.length > 0, (sub) => sub.where('barcodeStocks.stockZoneId', 'in', stockZoneIds))
              .$if(!!filter.from, (sub) => sub.where('barcodes.expDate', '>=', filter.from))
              .$if(!!filter.to, (sub) => sub.where('barcodes.expDate', '<=', filter.to))
              .select(({ fn }) => fn.sum('barcodeStocks.quantity').as('sum')),
            sql<number>`0`,
          ).as(`${warehouse.id.toString()}-physicalQuantity`)),
        ...warehouses.map((warehouse) => eb.fn.coalesce(
          eb.selectFrom('warehouseServiceBarcodeStocks as barcodeStocks')
            .innerJoin('warehouseServiceBarcodes as barcodes', 'barcodes.id', 'barcodeStocks.barcodeId')
            .leftJoin('export_quantities as eq', (join) =>
              join.onRef('eq.product_id', '=', ref('productStocks.productId'))
                .on('eq.warehouse_id', '=', warehouse.id))
            .where('barcodes.productId', '=', ref('productStocks.productId'))
            .where('barcodeStocks.warehouseId', '=', warehouse.id)
            .$if(!!stockZoneIds && stockZoneIds.length > 0, (sub) => sub
              .innerJoin('warehouseServiceCategories as zone', 'zone.id', 'barcodeStocks.stockZoneId')
              .where('barcodeStocks.stockZoneId', 'in', stockZoneIds)
              .where(sql<boolean>`CAST(zone.metadata ->>'isSaleArea' AS BOOLEAN)`, '=', true))
            .$if(!!filter.from || !!filter.to, (sub1) => sub1
              .$if(!!filter.from, (sub2) => sub2.where('barcodes.expDate', '>=', filter.from))
              .$if(!!filter.to, (sub2) => sub2.where('barcodes.expDate', '<=', filter.to)))
            .select(({ fn }) => [
              fn.coalesce(
                sql<number>`sum("barcode_stocks"."quantity") - coalesce(eq.quantity_to_export, 0)`,
                sql<number>`0`,
              ).as('availableQuantity'),
            ])
            .groupBy(['eq.quantityToExport']),
          sql<number>`0`,
        ).as(`${warehouse.id.toString()}-availableQuantity`)),
      ])
      .groupBy([
        'productStocks.productId',
        'productStocks.productName',
        'productStocks.sku',
        'productStocks.uomId',
        'productStocks.uomName',
      ])
      // pagination
      .$if(!!pageSize, (qb) =>
        qb.limit(pageSize))
      .$if(!!page, (qb) =>
        qb.offset(pageSize * (page - 1)))
      // Sort
      .$if(sortBy === 'product' && !!sortDirection, (qb) =>
        qb.orderBy('productStocks.productName', sortDirection as OrderByDirectionExpression))
      .$if(sortBy && sortBy !== 'product' && !!sortDirection, (qb) =>
        qb.orderBy(`${sortBy}-${filter.isPhysicalQuantity ? 'physicalQuantity' : 'availableQuantity'}`, sortDirection as OrderByDirectionExpression))
      .$if(!sortBy && !sortDirection, (qb) => qb.orderBy('productStocks.productName', 'asc'))
      .execute();
  }

  async export(platformId: number, filter: FilterProductStockParams) {
    const {
      sortBy,
      sortDirection,
      stockZoneIds,
    } = filter;
    return this.queryFilter(platformId, filter, true)
      .selectAll('productStocks')
      .select([
        'warehouse.name as warehouseName',
        'warehouse.color as warehouseColor',
      ])
      .select((eb) => [
        jsonArrayFrom(
          eb.selectFrom('warehouseServiceBarcodes as barcodes')
            .leftJoin('warehouseServiceBarcodeStocks as barcodeStocks', 'barcodeStocks.barcodeId', 'barcodes.id')
            .leftJoin('warehouseServiceCategories as stockZone', 'stockZone.id', 'barcodeStocks.stockZoneId')
            .selectAll('barcodes')
            .select(['stockZone.id as stockZoneId', 'stockZone.color as stockZoneColor', 'stockZone.name as stockZoneName'])
            .select('barcodeStocks.quantity')
            .whereRef('barcodes.productId', '=', 'productStocks.productId')
            .whereRef('barcodeStocks.warehouseId', '=', 'productStocks.warehouseId')
            .$if(!!stockZoneIds && stockZoneIds.length > 0, (sub) => sub.where('barcodeStocks.stockZoneId', 'in', stockZoneIds)),
        ).$notNull().as('barcodes'),
      ])
      .$if(!stockZoneIds, (qb) =>
        qb.select([
          'productStocks.availableQuantity as availableQuantity',
          'productStocks.physicalQuantity as physicalQuantity',
        ]).groupBy([
          'productStocks.id',
          'productStocks.productId',
          'productStocks.productName',
          'productStocks.sku',
          'productStocks.warehouseId',
          'warehouse.name',
          'warehouse.color',
          'productStocks.createdAt',
        ]))
      .$if(!!stockZoneIds && stockZoneIds.length > 0, (qb) =>
        qb.leftJoin('export_quantities as eq', (join) =>
          join.onRef('eq.product_id', '=', 'productStocks.productId')
            .onRef('eq.warehouse_id', '=', 'productStocks.warehouseId'))
          .select([
            ({ eb, ref }) => eb.fn.coalesce(
              eb.selectFrom('warehouseServiceBarcodeStocks as barcodeStocks')
                .innerJoin('warehouseServiceBarcodes as barcodes', 'barcodes.id', 'barcodeStocks.barcodeId')
                .where('barcodes.productId', '=', ref('productStocks.productId'))
                .where('barcodeStocks.warehouseId', '=', ref('productStocks.warehouseId'))
                .where('barcodeStocks.stockZoneId', 'in', stockZoneIds)
                .select(({ fn }) => fn.sum('barcodeStocks.quantity').as('sum')),
              sql<number>`0`,
            ).as('physicalQuantity'),

            ({ eb, ref }) => eb.fn.coalesce(
              eb.selectFrom('warehouseServiceBarcodeStocks as barcodeStocks')
                .innerJoin('warehouseServiceBarcodes as barcodes', 'barcodes.id', 'barcodeStocks.barcodeId')
                .innerJoin('warehouseServiceCategories as zone', 'zone.id', 'barcodeStocks.stockZoneId')
                .where('barcodes.productId', '=', ref('productStocks.productId'))
                .where('barcodeStocks.warehouseId', '=', ref('productStocks.warehouseId'))
                .where('barcodeStocks.stockZoneId', 'in', stockZoneIds)
                .where(sql<boolean>`CAST(zone.metadata ->>'isSaleArea' AS BOOLEAN)`, '=', true)
                .select(({ fn }) => [
                  fn.coalesce(
                    sql<number>`sum("barcode_stocks"."quantity") - coalesce(eq.quantity_to_export, 0)`,
                    sql<number>`0`,
                  ).as('availableQuantity'),
                ]),
              sql<number>`0`,
            ).as('availableQuantity'),
          ]).groupBy([
            'productStocks.id',
            'productStocks.productId',
            'productStocks.productName',
            'productStocks.sku',
            'productStocks.warehouseId',
            'warehouse.name',
            'warehouse.color',
            'eq.quantityToExport',
            'productStocks.createdAt',
          ]))
      // Sort
      .$if(sortBy === 'product' && !!sortDirection, (qb) =>
        qb.orderBy('productStocks.productName', sortDirection as OrderByDirectionExpression))
      .$if(sortBy === 'warehouse' && !!sortDirection, (qb) =>
        qb.orderBy('warehouse.name', sortDirection as OrderByDirectionExpression))
      .$if(sortBy === 'availableQuantity' && !!sortDirection, (qb) =>
        qb.orderBy('productStocks.availableQuantity', sortDirection as OrderByDirectionExpression))
      .$if(sortBy === 'physicalQuantity' && !!sortDirection, (qb) =>
        qb.orderBy('productStocks.physicalQuantity', sortDirection as OrderByDirectionExpression))
      .$if(!filter.sortBy && !filter.sortDirection, (qb) => qb.orderBy('createdAt', 'desc'))
      .execute();
  }

  async findByProductIds(platformId: number, ids: number[], warehouseId?: number) {
    return this.prismaService.warehouseServiceProductStock.findMany({
      where: {
        productId: { in: ids },
        platformId,
        ...(warehouseId ? { warehouseId } : {}),
      },
    });
  }

  async findOption(platformId: number, filter: FilterProductStockOptionParams) {
    const {
      page,
      pageSize,
      stockZoneIds,
    } = filter;

    return this.queryFilter(platformId, filter)
      // .selectAll('productStocks')
      .$if(!!stockZoneIds && stockZoneIds.length > 0, (qb) =>
        qb.where((eb) => eb.exists(
          eb.selectFrom('warehouseServiceBarcodes as barcodes')
            .leftJoin('warehouseServiceBarcodeStocks as barcodeStocks', 'barcodeStocks.barcodeId', 'barcodes.id')
            .selectAll('barcodes')
            .select('barcodeStocks.quantity')
            .whereRef('barcodes.productId', '=', 'productStocks.productId')
            .whereRef('barcodeStocks.warehouseId', '=', 'productStocks.warehouseId')
            .where('barcodeStocks.stockZoneId', 'in', stockZoneIds),
        )))
      .select(({ fn }) => [
        'productStocks.id',
        'productStocks.uomName',
        'productStocks.uomId',
        'productStocks.productName',
        'productStocks.productId',
        'productStocks.sku',
        fn.sum<number>('productStocks.availableQuantity').as('availableQuantity'),
        fn.sum<number>('productStocks.physicalQuantity').as('physicalQuantity'),
      ])
      .groupBy([
        'productStocks.id',
        'productStocks.uomName',
        'productStocks.uomId',
        'productStocks.productName',
        'productStocks.productId',
        'productStocks.sku',
      ])
      // pagination
      .$if(!!pageSize, (qb) =>
        qb.limit(pageSize))
      .$if(!!page, (qb) =>
        qb.offset(pageSize * (page - 1)))
      .execute();
  }

  async countOption(platformId: number, filter: FilterProductStockOptionParams) {
    const {
      stockZoneIds,
    } = filter;

    return this.queryFilter(platformId, filter)
      .$if(!!stockZoneIds && stockZoneIds.length > 0, (qb) =>
        qb.where((eb) => eb.exists(
          eb.selectFrom('warehouseServiceBarcodes as barcodes')
            .leftJoin('warehouseServiceBarcodeStocks as barcodeStocks', 'barcodeStocks.barcodeId', 'barcodes.id')
            .selectAll('barcodes')
            .select('barcodeStocks.quantity')
            .whereRef('barcodes.productId', '=', 'productStocks.productId')
            .whereRef('barcodeStocks.warehouseId', '=', 'productStocks.warehouseId')
            .where('barcodeStocks.stockZoneId', 'in', stockZoneIds),
        )))
      .select(({ fn }) => fn.count<number>('productStocks.id').as('count'))
      .executeTakeFirstOrThrow();
  }

  createMany(data: Prisma.WarehouseServiceProductStockCreateManyArgs) {
    return this.txHost.tx.warehouseServiceProductStock.createMany(data);
  }

  async updateAvailableQuantities(values: UpdateQuantityValues[], operation: 'increment' | 'decrement') {
    await updateMultiLineQuantity<UpdateQuantityValues>(
      this.txHost.tx,
      'warehouse_service_product_stocks',
      'available_quantity',
      ['platform_id', 'warehouse_id', 'product_id'],
      operation === 'increment' ? '+' : '-',
      values,
    );
  }

  async updatePhysicalQuantities(values: UpdateQuantityValues[], operation: 'increment' | 'decrement') {
    await updateMultiLineQuantity<UpdateQuantityValues>(
      this.txHost.tx,
      'warehouse_service_product_stocks',
      'physical_quantity',
      ['platform_id', 'warehouse_id', 'product_id'],
      operation === 'increment' ? '+' : '-',
      values,
    );
  }

  async updateAvailableQuantityByProductIds(warehouseId: number, platformId: number, productIds: number[]) {
    return this.txHost.tx.$executeRaw(
      Prisma.sql`
      CALL update_available_quantity(
        ${warehouseId}::integer, 
        ${platformId}::integer, 
        ${Prisma.sql`ARRAY[${Prisma.join(productIds)}]`}::integer[]
      )`,
    );
  }

  async inventory(platformId: number, filter: FilterInventoryParams) {
    return this.prismaService.warehouseServiceProductStock.findMany({
      where: {
        platformId,
        // availableQuantity: { gt: 0 },
        ...(filter.warehouseId ? { warehouseId: filter.warehouseId } : {}),
        ...(filter.productIds ? { productId: { in: filter.productIds } } : {}),
        ...(filter.skus ? { sku: { in: filter.skus } } : {}),
      },
    });
  }

  async getStocks(platformId: number) {
    return this.prismaService.warehouseServiceProductStock.findMany({
      where: {
        platformId,
      },
      select: {
        productId: true,
        productName: true,
        sku: true,
        uomId: true,
        uomName: true,
        warehouseId: true,
        physicalQuantity: true,
      },
    });
  }
}
