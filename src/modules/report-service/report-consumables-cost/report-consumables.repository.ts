import { ExportTransactionStatus } from '@prisma/client';

import { ExportTypeNames, SortOrder } from '@n-constants';
import { PrismaReportService } from '@n-database/prisma/prisma-report.service';
import { Injectable } from '@nestjs/common';
import { sql } from 'kysely';
import { FilterReportConsumablesDto, FilterReportConsumablesParams, ReportConsumablesCostSortBy } from './dto/filter-report-consumables.dto';

@Injectable()
export class ReportConsumablesRepository {
  constructor(private readonly prismaService: PrismaReportService) { }

  private queryFilter(platformId: number, filter: FilterReportConsumablesParams) {
    const { consumableTypeIds, warehouseIds, from, to } = filter;

    return this.prismaService.kysely
      .with('allProductPrices', (qb) =>
        qb.selectFrom('purchasingServicePrices as psp')
          .select([
            'psp.productId',
            'psp.price',
            'psp.start',
            'psp.end',
            'psp.createdAt',
            sql<number>`ABS(EXTRACT(EPOCH FROM (psp.created_at - ${from})))`.as('distanceFrom'),
            sql<number>`ABS(EXTRACT(EPOCH FROM (psp.created_at - ${to})))`.as('distanceTo'),
            sql<number>`LEAST(ABS(EXTRACT(EPOCH FROM (psp.created_at - ${from}))), ABS(EXTRACT(EPOCH FROM (psp.created_at - ${to}))))`.as('minDistance'),
          ])
          .where('psp.platformId', '=', platformId))
      .with('productPrices', (qb) =>
        qb.selectFrom((eb) =>
          eb.selectFrom('allProductPrices as app')
            .select([
              'app.productId',
              'app.price',
              'app.start',
              'app.end',
              sql<number>`ROW_NUMBER() OVER (PARTITION BY app.product_id ORDER BY app.min_distance ASC, app.created_at DESC)`.as('priceRank'),
            ])
            .as('ranked'))
          .select([
            'ranked.productId',
            'ranked.price',
            'ranked.start',
            'ranked.end',
          ])
          .where('ranked.priceRank', '=', 1))
      .with('exportedProducts', (qb) =>
        qb.selectFrom('warehouseServiceExportTransactionItems as wseti')
          .leftJoin('warehouseServiceExportTransactions as wset', 'wseti.transactionId', 'wset.id')
          .leftJoin('warehouseServiceExportRequests as wser', 'wset.requestId', 'wser.id')
          .leftJoin('categoryServiceCategories as exportTypes', 'wser.typeId', 'exportTypes.id')
          .leftJoin('warehouseServiceBarcodes as wsb', 'wseti.barcodeId', 'wsb.id')
          .rightJoin('productPrices as pp', 'wsb.productId', 'pp.productId')
          .select([
            'wsb.productId',
            'pp.price',
            sql<number>`sum(wseti.quantity)`.as('exportedQuantity'),
          ])
          .whereRef('wset.createdAt', '>=', sql`"pp"."start"`)
          .where((eb) => eb.or([
            eb('wset.updatedAt', '<=', eb.ref('pp.end')),
            eb('pp.end', 'is', null),
          ]))
          .where('wset.updatedAt', '>=', from)
          .where('wset.updatedAt', '<=', to)
          .where(() => sql`"wset"."status" = ${ExportTransactionStatus.DONE}::"ExportTransactionStatus"`)
          .where('exportTypes.name', '=', ExportTypeNames.SKIN_CARE)
          .where('wser.isActive', '=', true)
          // .where('wser.warehouseId', 'in', [78])
          .where('wset.platformId', '=', platformId)
          .$if(!!warehouseIds?.length, (subQb) =>
            subQb.where('wser.warehouseId', 'in', warehouseIds))
          .groupBy(['wsb.productId', 'pp.price']))
      .selectFrom('exportedProducts as ep')
      .leftJoin('productServiceProducts as psp', 'ep.productId', 'psp.id')
      .leftJoin('productServiceConsumableTypes as pct', 'psp.consumableId', 'pct.id')
      .leftJoin('categoryServiceCategories as uoms', 'psp.uomId', 'uoms.id')
      .$if(!!consumableTypeIds?.length, (subQb) =>
        subQb.where('psp.consumableId', 'in', consumableTypeIds));
  }

  async reportProductConsumables(
    platformId: number,
    filter: FilterReportConsumablesParams,
    limit: number,
    offset: number,
  ) {
    let query = this.queryFilter(platformId, filter)
      .select([
        'ep.productId',
        'ep.price',
        sql<number>`(ep.exported_quantity)`.as('quantityExported'),
        'psp.name as productName',
        'psp.sku as productSku',
        'pct.id as productConsumableTypeId',
        'pct.name as productConsumableTypeName',
        'uoms.id as uomId',
        'uoms.name as uomName',
      ])
      .limit(limit)
      .offset(offset);

    switch (filter.sortBy) {
      case ReportConsumablesCostSortBy.TOTAL_COST: {
        query = query.orderBy(sql<number>`
          (ep.exported_quantity * ep.price)
          ${sql.raw(filter.sortDirection)} NULLS LAST
        `);
        break;
      }
      default:
        query = query.orderBy(sql`
          ep.exported_quantity ASC NULLS LAST
        `);
    }

    return query.execute();
  }

  async countProductConsumables(
    platformId: number,
    filter: FilterReportConsumablesDto,
  ) {
    const result = await this.queryFilter(platformId, filter)
      .select([
        sql<number>`count(distinct (ep.product_id, ep.price))`.as('total'),
        sql<number>`sum(ep.price * ep.exported_quantity)`.as('totalCost'),
      ])
      .executeTakeFirst();

    return result;
  }

  async exportConsumablesReport(platformId: number, filter: FilterReportConsumablesDto, limit: number, offset: number) {
    return this.queryFilter(platformId, filter)
      .select([
        'ep.productId',
        'ep.price',
        sql<number>`(ep.exported_quantity)`.as('quantityExported'),
        sql<number>`(ep.exported_quantity * ep.price)`.as('totalCost'),
        'psp.name as productName',
        'psp.sku as productSku',
        'pct.id as productConsumableTypeId',
        'pct.name as productConsumableTypeName',
        'uoms.id as uomId',
        'uoms.name as uomName',
      ])
      .orderBy('ep.productId', 'asc')
      .limit(limit)
      .offset(offset)
      .execute();
  }
}
