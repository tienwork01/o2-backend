import { Injectable } from '@nestjs/common';
import { PrismaReportService } from '@n-database/prisma/prisma-report.service';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import moment from 'moment-timezone';
import { sql, type OrderByDirectionExpression } from 'kysely';
import { ExportTransactionStatus, ImportTransactionStatus } from '@prisma/client';
import type { GetDetailInventoryParams } from './dtos/detail-inventory.dto';
import { FilterInventoryParams } from './dtos/filter-inventory.dto';
import { COMMON_CONSTANT, SortOrder } from '../../../constants';

@Injectable()
export class InventoryRepository {
  constructor(
    private readonly prismaService: PrismaReportService,
  ) { }

  queryFilter(filter: FilterInventoryParams) {
    const fromDate = filter.from;
    const toDate = moment(filter.to).tz(TIMEZONE_VN).startOf('days').toDate();

    return this.prismaService.kysely
      .with('beginningInventory', (db) =>
        db
          .selectFrom('reportServiceWarehouseInventories')
          .select(({ fn }) => [
            'productId',
            'warehouseId',
            fn.sum('beginningQuantity').as('beginningQuantity'),
            'productName',
            'productSku',
            'warehouseName',
            'uomId',
            'uomName',
          ])
          .where('isActive', '=', true)
          .where('date', '=', fromDate)
          .$if(!!filter.warehouseIds?.length, (qb) =>
            qb.where('warehouseId', 'in', filter.warehouseIds!))
          .$if(!!filter.productIds?.length, (qb) =>
            qb.where('productId', 'in', filter.productIds!))
          .groupBy([
            'productId',
            'warehouseId',
            'productName',
            'productSku',
            'warehouseName',
            'uomId',
            'uomName',
          ]))
      .with('inoutSummary', (db) =>
        db
          .selectFrom('reportServiceWarehouseInventories')
          .select((eb) => [
            'productId',
            'productSku',
            'warehouseId',
            eb.fn.sum('totalQuantityExport').as('totalExport'),
            eb.fn.sum('totalQuantityImport').as('totalImport'),
          ])
          .where('isActive', '=', true)
          .where('date', '>=', fromDate)
          .where('date', '<=', toDate)
          .$if(!!filter.warehouseIds?.length, (qb) =>
            qb.where('warehouseId', 'in', filter.warehouseIds!))
          .$if(!!filter.productIds?.length, (qb) =>
            qb.where('productId', 'in', filter.productIds!))
          .groupBy(['productId', 'productSku', 'warehouseId']))
      // Combine keys
      .with('allKeys', (db) =>
        db
          .selectFrom('beginningInventory')
          .select(['productId', 'productSku', 'warehouseId'])
          .union(
            db.selectFrom('inoutSummary').select(['productId', 'productSku', 'warehouseId']),
          ))
      // Final select
      .selectFrom('allKeys')
      .leftJoin('beginningInventory as bi', (join) =>
        join
          .onRef('allKeys.productId', '=', 'bi.productId')
          .onRef('allKeys.warehouseId', '=', 'bi.warehouseId'))
      .leftJoin('inoutSummary as ios', (join) =>
        join
          .onRef('allKeys.productId', '=', 'ios.productId')
          .onRef('allKeys.warehouseId', '=', 'ios.warehouseId'))

      .$if(!!filter.skus?.length, (qb) =>
        qb.where('allKeys.productSku', 'in', filter.skus))

      .$if(!!filter.search, (qb) =>
        qb.where((sub) => sub.or([
          sub.eb('bi.productName', 'ilike', `%${filter.search}%`),
          sub.eb('allKeys.productSku', '=', filter.search),
        ])));
  }

  async findAll(filter: FilterInventoryParams) {
    const { pageSize, page, sortBy, sortDirection } = filter;
    return this.queryFilter(filter)
      .innerJoin('reportServiceCategories as warehouse', 'warehouse.id', 'allKeys.warehouseId')
      .select((eb) => [
        'allKeys.productId',
        'allKeys.warehouseId',
        'warehouse.name as warehouseName',
        'warehouse.color as warehouseColor',
        'bi.productName',
        'bi.productSku',
        'bi.warehouseName',
        'bi.uomId',
        'bi.uomName',
        'bi.beginningQuantity',
        'ios.totalImport',
        'ios.totalExport',
        sql<Number>`
          (${eb.ref('bi.beginningQuantity')} + ${eb.ref('ios.totalImport')}) - ${eb.ref('ios.totalExport')}
        `.as('endingQuantity'),
      ])

      // Sort
      .$if(!sortBy && !sortDirection, (qb) =>
        qb.orderBy('ios.totalExport', SortOrder.DESC))

      .$if(sortBy === 'totalExport' && !!sortDirection, (qb) =>
        qb.orderBy('ios.totalExport', sortDirection as OrderByDirectionExpression))

      .$if(sortBy === 'beginningQuantity' && !!sortDirection, (qb) =>
        qb.orderBy('bi.beginningQuantity', sortDirection as OrderByDirectionExpression))

      .$if(sortBy === 'totalImport' && !!sortDirection, (qb) =>
        qb.orderBy('ios.totalImport', sortDirection as OrderByDirectionExpression))

      .$if(sortBy === 'endingQuantity' && !!sortDirection, (qb) =>
        qb.orderBy((eb) =>
          sql<Number>`
          (${eb.ref('bi.beginningQuantity')} + ${eb.ref('ios.totalImport')}) - ${eb.ref('ios.totalExport')}
        `, sortDirection as OrderByDirectionExpression))

      .offset(pageSize * (page - 1))
      .limit(pageSize)
      .execute();
  }

  async count(filter: FilterInventoryParams) {
    return this.queryFilter(filter)
      .select((eb) => [
        eb.fn.countAll<number>().as('total'),
      ])
      .executeTakeFirst();
  }

  async export(filter: FilterInventoryParams, limit: number, offset: number) {
    return this.queryFilter(filter)
      .select((eb) => [
        'allKeys.productId',
        'allKeys.warehouseId',
        'bi.productName',
        'bi.productSku',
        'bi.warehouseName',
        'bi.uomId',
        'bi.uomName',
        'bi.beginningQuantity',
        'ios.totalImport',
        'ios.totalExport',
        // 'ci.endingQuantity',
        sql<Number>`
        (${eb.ref('bi.beginningQuantity')} + ${eb.ref('ios.totalImport')}) - ${eb.ref('ios.totalExport')}
      `.as('endingQuantity'),
      ])
      .limit(limit)
      .offset(offset)
      .execute();
  }

  async getStockZoneByWarehouseId(platformId: number, warehouseId: number) {
    return this.prismaService.reportServiceCategory.findMany({
      where: {
        platformId,
        metadata: {
          path: ['warehouseId'],
          equals: warehouseId,
        },
      },
      select: { id: true },
    });
  }

  async getDetailExport(filter: GetDetailInventoryParams) {
    return this.prismaService.kysely
      .selectFrom('warehouseServiceExportTransactionItems as eti')
      .innerJoin('warehouseServiceBarcodes as b', 'b.id', 'eti.barcodeId')
      .select([
        'b.barcode',
        'b.expDate',
        'b.lotNumber',
        sql`SUM(eti.quantity)`.as('quantity'),
      ])
      .where('eti.createdAt', '>=', filter.from)
      .where('eti.createdAt', '<=', filter.to)
      .where((eb) => eb.exists(
        eb.selectFrom('warehouseServiceExportTransactions as et')
          .whereRef('et.id', '=', 'eti.transactionId')
          .where(sql<string>`CAST(et.status AS TEXT)`, '=', ExportTransactionStatus.DONE)
          .where('et.stockZoneId', 'in', filter.stockZoneIds)
          .where(
            (eb) => eb.exists(
              eb.selectFrom('warehouseServiceExportRequestItems as eri')
                .whereRef('eri.requestId', '=', 'et.requestId')
                .whereRef('eri.lineItemId', '=', 'eti.itemLineId')
                .where('eri.productId', '=', filter.productId),
            ))
      ))
      .groupBy(['b.barcode', 'b.expDate', 'b.lotNumber'])
      .execute();
  }

  async getDetailImport(filter: GetDetailInventoryParams) {
    return this.prismaService.kysely
      .selectFrom('warehouseServiceImportTransactionItems as iti')
      .innerJoin('warehouseServiceBarcodes as b', 'b.id', 'iti.barcodeId')
      .select([
        'b.barcode',
        'b.expDate',
        'b.lotNumber',
        sql`SUM(iti.quantity)`.as('quantity'),
      ])
      .where('iti.createdAt', '>=', filter.from)
      .where('iti.createdAt', '<=', filter.to)
      .where((eb) => eb.exists(
        eb.selectFrom('warehouseServiceImportTransactions as it')
          .whereRef('it.id', '=', 'iti.transactionId')
          .where(sql<string>`CAST(it.status AS TEXT)`, '=', ImportTransactionStatus.DONE)
          .where('it.stockZoneId', 'in', filter.stockZoneIds)
          .where(
            (eb) => eb.exists(
              eb.selectFrom('warehouseServiceImportRequestItems as iri')
                .whereRef('iri.requestId', '=', 'it.requestId')
                .whereRef('iri.lineItemId', '=', 'iti.itemLineId')
                .where('iri.productId', '=', filter.productId),
            ))
      ))
      .groupBy(['b.barcode', 'b.expDate', 'b.lotNumber'])
      .execute();
  }

  async getDetailQuantity(filter: GetDetailInventoryParams, column: 'beginningQuantity' | 'endingQuantity') {
    const date = column === 'beginningQuantity'
      ? filter.from
      : moment(filter.to).tz(TIMEZONE_VN).startOf('days').toDate();

    return this.prismaService.reportServiceWarehouseInventoryBarcode.findMany({
      where: {
        inventory: {
          productId: filter.productId,
          warehouseId: filter.warehouseId,
          date,
          isActive: true,
        },
      },
    });
  }

  
}
