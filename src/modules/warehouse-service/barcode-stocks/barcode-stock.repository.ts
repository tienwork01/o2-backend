import { PrismaService } from '@n-database/prisma/prisma.service';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { Injectable } from '@nestjs/common';
import { Prisma, WarehouseServiceCategory } from '@prisma/client';
import { updateMultiLineQuantity } from '@n-utils';
import { sql } from 'kysely';
import { FilterBarcodeStockParams } from './dto/filter-barcode-stock.dto';
import { StockUpdateParams } from './dto/update-barcode-stock';

type UpdateQuantityValues =
  [platform_id: number, barcode_id: number, stock_zone_id: number, warehouse_id: number, quantity: number];

@Injectable()
export class BarcodeStockRepository {
  constructor(
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
    private readonly prismaService: PrismaService,
  ) { }

  private queryFilter(platformId: number, filter: FilterBarcodeStockParams) {
    const {
      search,
      warehouseIds,
      stockZoneIds,
      productIds,
      from,
      to,
    } = filter;

    return this.prismaService.kysely.selectFrom('warehouseServiceBarcodeStocks as barcodeStocks')
      .leftJoin('warehouseServiceBarcodes as barcode', 'barcodeStocks.barcodeId', 'barcode.id')
      .leftJoin('warehouseServiceCategories as stockZone', 'stockZone.id', 'barcodeStocks.stockZoneId')
      .where('barcodeStocks.platformId', '=', platformId)
      .where('barcodeStocks.quantity', '>', 0)
      .$if(!!warehouseIds && warehouseIds.length > 0, (qb) =>
        qb.where('barcodeStocks.warehouseId', 'in', warehouseIds))
      .$if(!!stockZoneIds && stockZoneIds.length > 0, (qb) =>
        qb.where('barcodeStocks.stockZoneId', 'in', stockZoneIds))
      .$if(!!productIds && productIds.length > 0, (qb) =>
        qb.where('barcode.productId', 'in', productIds))
      .$if(!!from, (qb) =>
        qb.where('barcode.expDate', '>=', from))
      .$if(!!to, (qb) => qb.where('barcode.expDate', '<=', to))
      .$if(!!filter.search, (qb) =>
        qb.where((eb) => eb.or([
          eb('barcode.barcode', 'ilike', `%${search}%`),
          eb('barcode.lotNumber', 'ilike', `%${search}%`),
        ])));
  }

  async findAll(platformId: number, filter: FilterBarcodeStockParams) {
    const {
      page,
      pageSize,
    } = filter;
    return this.queryFilter(platformId, filter)
      .selectAll('barcodeStocks')
      .selectAll('barcode')
      .select(['stockZone.id as stockZoneId', 'stockZone.color as stockZoneColor', 'stockZone.name as stockZoneName'])
      // pagination
      .$if(!!pageSize, (qb) =>
        qb.limit(pageSize))
      .$if(!!page, (qb) =>
        qb.offset(pageSize * (page - 1)))
      // Sort
      .orderBy('barcode.expDate', 'asc')
      .execute();
  }

  async findSummary(platformId: number, filter: FilterBarcodeStockParams, warehouses: WarehouseServiceCategory[]) {
    const {
      page,
      pageSize,
      stockZoneIds,
    } = filter;
    return this.queryFilter(platformId, filter)
      .select(({ eb }) => [
        ...warehouses.map((warehouse) =>
          eb.fn.coalesce(
            eb.selectFrom('warehouseServiceBarcodeStocks as bs')
              .where('bs.warehouseId', '=', warehouse.id)
              .whereRef('bs.barcodeId', '=', 'barcodeStocks.barcodeId')
              .$if(!!stockZoneIds && stockZoneIds.length > 0, (qb) =>
                qb.where('bs.stockZoneId', 'in', stockZoneIds))
              .select(({ fn }) => fn.sum('bs.quantity').as('sum'))
              .groupBy('bs.warehouseId'),
            sql<number>`0`,
          ).as(`${warehouse.id}-quantity`)),
        // fn.sum<number>('barcodeStocks.quantity').as('quantity'),
        'barcode.productId',
        'barcode.expDate',
        'barcode.lotNumber',
        'barcode.barcode',
      ])
      .groupBy(['barcodeStocks.barcodeId', 'barcode.productId', 'barcode.expDate', 'barcode.lotNumber', 'barcode.barcode'])
      // pagination
      .$if(!!pageSize, (qb) =>
        qb.limit(pageSize))
      .$if(!!page, (qb) =>
        qb.offset(pageSize * (page - 1)))
      // Sort
      .orderBy('barcode.expDate', 'asc')
      .execute();
  }

  async getBarcodeStocksWithProduct(platformId: number, warehouseId: number, stockZoneId?: number, productIds?: number[]) {
    if (stockZoneId) {
      return this.txHost.tx.$queryRaw<{ warehouse_id: number; stock_zone_id: number; quantity: number; product_id: number }[]>(Prisma.sql`
      SELECT
        wsbs.warehouse_id,
        wsbs.stock_zone_id,
        SUM(wsbs.quantity)::int as quantity,
        j1.product_id
      FROM warehouse_service_barcode_stocks wsbs
      INNER JOIN warehouse_service_barcodes j1 ON j1.id = wsbs.barcode_id
      WHERE wsbs.platform_id = ${platformId}
        AND wsbs.warehouse_id = ${warehouseId}
        AND wsbs.stock_zone_id = ${stockZoneId}
        ${productIds && productIds.length ? Prisma.sql`AND j1.product_id IN (${Prisma.join(productIds)})` : Prisma.empty}
        AND j1.id IS NOT NULL
        AND wsbs.is_active = 'true'
      GROUP BY j1.product_id, wsbs.stock_zone_id, wsbs.warehouse_id;
    `);
    }
    return this.txHost.tx.$queryRaw<{ warehouse_id: number; stock_zone_id: number; quantity: number; product_id: number }[]>(Prisma.sql`
      SELECT
        wsps.warehouse_id,
        wsps.product_id,
        wsps.available_quantity as quantity
      FROM warehouse_service_product_stocks wsps
      WHERE wsps.platform_id = ${platformId}
        AND wsps.warehouse_id = ${warehouseId}
        ${productIds && productIds.length ? Prisma.sql`AND wsps.product_id IN (${Prisma.join(productIds)})` : Prisma.empty}
        AND wsps.is_active = 'true';
    `);
  }

  count(platformId: number, filter: FilterBarcodeStockParams) {
    return this.queryFilter(platformId, filter)
      .select(({ fn }) => fn.count<number>('barcodeStocks.id').as('count'))
      .executeTakeFirstOrThrow();
  }

  countSummary(platformId: number, filter: FilterBarcodeStockParams) {
    return this.queryFilter(platformId, filter)
      .select(sql<number>`COUNT(distinct "barcode_stocks"."barcode_id")`.as('count'))
      .executeTakeFirstOrThrow();
  }

  createMany(data: Prisma.WarehouseServiceBarcodeStockCreateManyArgs) {
    return this.txHost.tx.warehouseServiceBarcodeStock.createMany(data);
  }

  async updateStock(params: StockUpdateParams, operation: 'increment' | 'decrement'): Promise<void> {
    const {
      platformId, barcodeId, stockZoneId, warehouseId, quantity,
    } = params;

    await this.txHost.tx.warehouseServiceBarcodeStock.upsert({
      where: {
        platformId_barcodeId_stockZoneId_warehouseId: {
          platformId, barcodeId, stockZoneId, warehouseId,
        },
      },
      update: { quantity: { [operation]: quantity } },
      create: {
        platformId,
        warehouseId,
        barcodeId,
        stockZoneId,
        quantity: operation === 'increment' ? quantity : 0,
      },
    });

    const getProductByBarcodeId = await this.txHost.tx.warehouseServiceBarcode.findUnique({
      where: { id: barcodeId },
    });

    const {
      productId, productName, sku, uomId, uomName,
    } = getProductByBarcodeId;

    await this.txHost.tx.warehouseServiceProductStock.upsert({
      create: {
        platformId,
        productId,
        productName,
        sku,
        uomId,
        uomName,
        warehouseId,
        availableQuantity: operation === 'increment' ? quantity : 0,
        physicalQuantity: operation === 'increment' ? quantity : 0,
      },
      update: {
        availableQuantity: { [operation]: quantity },
      },
      where: {
        platformId_productId_warehouseId: { platformId, productId, warehouseId },
      },
    });
  }

  async updateStockBarcodeQuantities(values: UpdateQuantityValues[], operation: 'increment' | 'decrement') {
    await updateMultiLineQuantity<UpdateQuantityValues>(
      this.txHost.tx,
      'warehouse_service_barcode_stocks',
      'quantity',
      ['platform_id', 'warehouse_id', 'stock_zone_id', 'barcode_id'],
      operation === 'increment' ? '+' : '-',
      values,
    );
  }

  async getByIds(platformId: number, barcodeIds: number[]) {
    return this.txHost.tx.warehouseServiceBarcodeStock.findMany({
      where: {
        platformId,
        barcodeId: { in: barcodeIds },
      },
    });
  }

  async getByWarehouseIdAndStockZoneIdAndBarcodeIds(
    platformId: number,
    warehouseId: number,
    stockZoneId: number,
    barcodeIds: number[],
  ) {
    return this.txHost.tx.warehouseServiceBarcodeStock.findMany({
      where: {
        platformId,
        warehouseId,
        stockZoneId,
        barcodeId: { in: barcodeIds },
      },
    });
  }
}
