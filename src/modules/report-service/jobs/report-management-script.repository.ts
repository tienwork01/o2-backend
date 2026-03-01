import { Injectable } from '@nestjs/common';

import { PrismaReportService } from '@n-database/prisma/prisma-report.service';
import { PrismaService } from '@n-database/prisma/prisma.service';
import {
  logger,
} from '@n-utils';
import { sql } from 'kysely';

import { TEST_NAME_REGEX } from '@n-constants';
import { CategoryType } from '@prisma/client';
import { ManagementReportRepository } from '../report-management/report-management.repository';

@Injectable()
export class ReportManagementScriptRepository {
  private readonly logger = logger({
    infoFile: 'jobs-info.log',
    errorFile: 'jobs-error.log',
  });

  private readonly platformId = 1;

  constructor(
    private readonly prismaWrite: PrismaService,
    private readonly prismaRead: PrismaReportService,
    private readonly reportManagementRepository: ManagementReportRepository,
  ) { }

  async reportContactChannel(startDay: Date, endDay: Date) {
    try {
      await this.prismaWrite.reportServiceContactChannel.deleteMany({
        where: {
          date: {
            gte: startDay,
            lt: endDay,
          },
        },
      });

      const branches = await this.prismaRead.reportServiceCategory.findMany({
        where: {
          platformId: this.platformId,
          categoryType: CategoryType.branch,
          metadata: {
            path: ['isTesting'],
            equals: false,
          },
        },
      });


      const warehouses = await this.prismaRead.reportServiceCategory.findMany({
        where: {
          platformId: this.platformId,
          categoryType: CategoryType.warehouse,
          metadata: {
            path: ['isTesting'],
            equals: false,
          },
        },
      });

      const reportCustomerData = await this.reportManagementRepository.reportContactChannelV2(
        this.platformId,
        {
          from: startDay,
          to: endDay,
          branchIds: branches.map((b) => b.id) || [],
          warehouseIds: warehouses.map((b) => b.id) || [],
        },
      );

      const addDateToData = reportCustomerData.map((one) => ({
        ...one,
        leadsCount: one.leadsCount ? Number(one.leadsCount) : 0,
        invoiceCount: one.invoiceCount ? Number(one.invoiceCount) : 0,
        firstOrderRevenue: one.firstOrderRevenue ? Number(one.firstOrderRevenue) : 0,
        date: startDay,
      }));

      await this.prismaWrite.reportServiceContactChannel.createMany({
        data: addDateToData,
        skipDuplicates: true,
      });
    } catch (error) {
      // eslint-disable-next-line no-console
      console.log(error);
      this.logger.error('Report contact channel error:', error);
    }
  }

  async reportCompanySource(startDay: Date, endDay: Date) {
    try {
      await this.prismaWrite.reportServiceCompanySource.deleteMany({
        where: {
          date: {
            gte: startDay,
            lt: endDay,
          },
        },
      });

      const branches = await this.prismaRead.reportServiceCategory.findMany({
        where: {
          platformId: this.platformId,
          categoryType: CategoryType.branch,
        },
      });

      const testBranchId = branches.find((branch) => branch.name.toLocaleLowerCase().includes(TEST_NAME_REGEX))?.id;

      const reportCustomerData = await this.reportManagementRepository.reportCompanySource(
        this.platformId,
        {
          from: startDay,
          to: endDay,
        },
        testBranchId,
      );

      const addDateToData = reportCustomerData.map((one) => ({
        ...one,
        leadsCount: one.leadsCount ? Number(one.leadsCount) : 0,
        invoiceCount: one.invoiceCount ? Number(one.invoiceCount) : 0,
        firstOrderRevenue: one.firstOrderRevenue ? Number(one.firstOrderRevenue) : 0,
        date: startDay,
      }));

      await this.prismaWrite.reportServiceCompanySource.createMany({
        data: addDateToData,
        skipDuplicates: true,
      });
    } catch (error) {
      // eslint-disable-next-line no-console
      console.log(error);
      this.logger.error('Report company sources error:', error);
    }
  }

  async reportVip(startDay: Date, endDay: Date) {
    try {
      await this.prismaWrite.reportServiceVip.deleteMany({
        where: {
          date: {
            gte: startDay,
            lt: endDay,
          },
        },
      });

      const reportData = await this.prismaRead.kysely
        .with('filteredPayments', (db) =>
          db.selectFrom('orderServicePayments as osp')
            .select([
              'osp.orderId as orderId',
              sql`MAX("osp"."created_at")`.as('paymentDate'),
            ])
            .groupBy('osp.orderId')
            .having(sql`MAX("osp"."created_at")`, '>=', startDay)
            .having(sql`MAX("osp"."created_at")`, '<', endDay))
        .with('vipTransactions', (db) =>
          db.selectFrom('orderServiceOrders as oso')
            .innerJoin('orderServiceItems as osi', 'osi.orderId', 'oso.id')
            .innerJoin('reportServiceVipServices as rsvs', 'rsvs.productId', 'osi.productId')
            .innerJoin('filteredPayments as fp', 'fp.orderId', 'oso.id')
            .select([
              'oso.customerId',
              'oso.platformId',
              'oso.code',
              'oso.referenceCode',
              'oso.branchId',
              sql<string>`CAST(oso.status AS TEXT)`.as('status'),
              sql<string>`CAST(oso.order_type AS TEXT)`.as('orderType'),
              'osi.quantity',
              'rsvs.type as vipTypeId',
              'fp.paymentDate',
            ])
            .where('osi.quantity', '!=', 0)
            .where(sql<string>`CAST(oso.status AS TEXT)`, 'in', ['PAID', 'EXPORTED', 'IMPORTED', 'REFUNDED']))
        .with('vipQuantities', (db) =>
          db.selectFrom('vipTransactions as vt')
            .select([
              'vt.customerId',
              'vt.branchId',
              'vt.vipTypeId',
              sql<string>`DATE(vt.payment_date)`.as('date'),
              sql<number>`
          SUM(
            CASE 
              WHEN vt.order_type = 'SO' AND vt.status IN ('PAID', 'EXPORTED') THEN vt.quantity
              WHEN vt.order_type = 'SOR' AND vt.status IN ('IMPORTED', 'REFUNDED') 
                AND EXISTS (
                  SELECT 1 FROM vip_transactions vt2 
                  WHERE vt2.code = vt.reference_code
                  AND DATE(vt2.payment_date) = DATE(vt.payment_date)
                ) THEN -vt.quantity
              ELSE 0 
            END
          )`.as('netQuantity'),
            ])
            .groupBy(['vt.customerId', 'vt.vipTypeId', sql<string>`DATE(vt.payment_date)`, 'vt.branchId']))
        .selectFrom('vipQuantities')
        .leftJoin('orderServiceCategories as branch', 'branch.id', 'vipQuantities.branchId')
        .where('netQuantity', '>', 0)
        .select([
          'platformId',
          'date',
          'vipTypeId',
          sql<number>`CAST(COUNT(DISTINCT customer_id) AS INTEGER)`.as('count'),
          'branch.id as branchId',
          'branch.name as branchName',
        ])
        .groupBy(['date', 'vipTypeId', 'branch.id', 'branch.name'])
        .execute();

      await this.prismaWrite.reportServiceVip.createMany({
        data: reportData,
        skipDuplicates: true,
      });
    } catch (error) {
      this.logger.error('Report vip error:', error);
    }
  }
}
