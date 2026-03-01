import { CategoryType, ExportTransactionStatus, ServiceUsage } from '@prisma/client';
import { Injectable } from '@nestjs/common';
import { sql } from 'kysely';

import { ExportTypeNames } from '@n-constants';
import { PrismaReportService } from '@n-database/prisma/prisma-report.service';
import { FilterReportConsumablesDto, FilterReportConsumablesParams } from './dto/filter-report-consumables.dto';

@Injectable()
export class ReportConsumablesRepository {
  constructor(private readonly prismaService: PrismaReportService) { }

  private queryFilter(platformId: number, filter: FilterReportConsumablesDto) {
    const { consumableTypeIds, branchIds, warehouseIds, from, to } = filter;

    return this.prismaService.kysely
      .with('productConsumableTypes', (qb) =>
        qb.selectFrom('productServiceConsumableTypes as psct')
          .where('psct.platformId', '=', platformId)
          .where('psct.isActive', '=', true)
          .select([
            'psct.id as productConsumableTypeId',
            'psct.name as productConsumableTypeName',
          ])
          .$if(!!(consumableTypeIds && consumableTypeIds.length > 0), (subQb) =>
            subQb.where('psct.id', 'in', consumableTypeIds)))
      .with('serviceUsages', (qb) =>
        qb.selectFrom('clinicServiceServiceUsages as cssu')
          .innerJoin('clinicServiceServiceWallets as cssw', 'cssw.id', 'cssu.productId')
          .innerJoin('clinicServiceVisits as csv', 'csv.id', 'cssu.visitId')
          .select([
            'cssw.productId',
            sql<number>`count(cssu.id)`.as('totalTimeUsed'),
          ])
          .where(() => sql`"cssu"."status" = ${ServiceUsage.DONE}::"ServiceUsage"`)
          .where('cssu.createdAt', '>=', from)
          .where('cssu.createdAt', '<=', to)
          .where('cssu.platformId', '=', platformId)
          .$if(!!(branchIds && branchIds.length > 0), (subQb) =>
            subQb.where('csv.branchId', 'in', branchIds))
          .groupBy('cssw.productId'))
      .with('exportedProducts', (qb) =>
        qb.selectFrom('warehouseServiceExportTransactionItems as wseti')
          .leftJoin('warehouseServiceExportTransactions as wset', 'wseti.transactionId', 'wset.id')
          .leftJoin('warehouseServiceExportRequests as wser', 'wset.requestId', 'wser.id')
          .leftJoin('categoryServiceCategories as exportTypes', 'wser.typeId', 'exportTypes.id')
          .leftJoin('warehouseServiceBarcodes as wsb', 'wseti.barcodeId', 'wsb.id')
          .leftJoin('productServiceProducts as psp', 'wsb.productId', 'psp.id')
          .select([
            'psp.consumableId',
            sql<number>`sum(wseti.quantity * psp.total_consumption_unit)`.as('exportedQuantity'),
          ])
          .where(() => sql`"wset"."status" = ${ExportTransactionStatus.DONE}::"ExportTransactionStatus"`)
          .where('exportTypes.name', '=', ExportTypeNames.SKIN_CARE)
          .where('wset.createdAt', '>=', from)
          .where('wset.createdAt', '<=', to)
          .where('wset.platformId', '=', platformId)
          .$if(!!(warehouseIds && warehouseIds.length > 0), (subQb) =>
            subQb.where('wser.warehouseId', 'in', warehouseIds))
          .groupBy('psp.consumableId'))
      .with('reportConsumablesWithTotalUsed', (qb) =>
        qb.selectFrom('productConsumableTypes as pct')
          .leftJoin('productServiceProductConsumableItems as pspci', 'pct.productConsumableTypeId', 'pspci.consumableTypeId')
          .leftJoin('productServiceProductConsumables as pspc', (join) =>
            join.onRef('pspci.consumableId', '=', 'pspc.id')
              .on('pspc.isActive', '=', true))
          .leftJoin('serviceUsages', 'pspc.productId', 'serviceUsages.productId')
          .select([
            'pct.productConsumableTypeId',
            sql<number>`sum(service_usages.total_time_used * pspci.quantity)`.as('totalUsed'),
          ])
          .groupBy('pct.productConsumableTypeId'))
      .selectFrom('reportConsumablesWithTotalUsed as rctu')
      .leftJoin('exportedProducts as ep', 'rctu.productConsumableTypeId', 'ep.consumableId')
      .select([
        'rctu.productConsumableTypeId',
        // 'rctu.totalUsed',
        // 'ep.exportedQuantity as totalExported',
        sql<number>`ROUND(rctu.total_used::numeric, 2)`.as('totalUsed'),
        sql<number>`ROUND(ep.exported_quantity::numeric, 2)`.as('totalExported'),
      ]);
  }

  async reportProductConsumables(
    platformId: number,
    filter: FilterReportConsumablesParams,
    limit: number,
    offset: number,
  ) {
    return this.queryFilter(platformId, filter)
      .orderBy(sql`
        ep.exported_quantity desc NULLS LAST
      `)
      .orderBy(sql`
        rctu.total_used desc NULLS LAST
      `)
      .limit(limit)
      .offset(offset)
      .execute();
  }

  async countProductConsumables(
    platformId: number,
    filter: FilterReportConsumablesParams,
  ) {
    const { consumableTypeIds } = filter;
    const result = await this.prismaService.kysely
      .selectFrom('productServiceConsumableTypes as psct')
      .where('psct.platformId', '=', platformId)
      .where('psct.isActive', '=', true)
      .$if(!!(consumableTypeIds && consumableTypeIds.length > 0), (subQb) =>
        subQb.where('psct.id', 'in', consumableTypeIds))
      .select(({ fn }) =>
        fn.count<bigint>('psct.id').as('total'))
      .executeTakeFirst();

    return Number(result?.total) || 0;
  }

  async exportConsumablesReport(platformId: number, filter: FilterReportConsumablesDto) {
    return this.queryFilter(platformId, filter)
      .execute();
  }

  async getProductConsumablesWithConsumerUnit(platformId: number) {
    return this.prismaService.kysely
      .selectFrom('productServiceConsumableTypes as pct')
      .leftJoin('productServiceCategories as consumerUnits', 'consumerUnits.id', 'pct.consumerUnitId')
      .select([
        'pct.id as productConsumableTypeId',
        'pct.name as productConsumableTypeName',
        'consumerUnits.id as consumerUnitId',
        'consumerUnits.name as consumerUnitName',
      ])
      .where('pct.platformId', '=', platformId)
      .execute();
  }
}
