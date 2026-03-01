import {
  CONTACT_CHANNEL,
  TEST_BRANCH_IDS, TEST_NAME_REGEX, TEST_WAREHOUSE_IDS,
  UNKNOWN_COMPANY_SOURCE_ID,
  UNKNOWN_CONTACT_CHANNEL_ID,
} from '@n-constants';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { PrismaReportService } from '@n-database/prisma/prisma-report.service';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { DateRangeDto } from '@n-dtos';
import { Injectable } from '@nestjs/common';
import { OptionType, OrderStatus } from '@prisma/client';
import { sql } from 'kysely';
import moment from 'moment-timezone';
import { FilterReportCompanySourceDto, FilterReportContactChannelDto, FilterReportVipDto, type FilterReportContactChannelParams } from './dto/filter-report-management.dto';

type ReportItem = {
  contactChannelId: number;
  leadCount: number;
  visitCount: number;
  goWithNewCount: number;
  goWithOldCount: number;
  referredCount: number;
  invoiceCount: number;
  totalRevenue: number;
};

@Injectable()
export class ManagementReportRepository {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly prismaRead: PrismaReportService,
  ) { }

  async reportContactChannelV2(platformId: number, filter: FilterReportContactChannelParams) {
    const { from, to, branchIds, warehouseIds } = filter;

    const listContactChannels = await this.prismaRead.kysely
      .selectFrom('customerServiceAutocompleteOptions as csao')
      .selectAll()
      .where(sql<string>`csao.type::TEXT`, '=', OptionType.CONTACT_CHANNEL)
      .execute();

    const listCompanySources = await this.prismaRead.kysely
      .selectFrom('customerServiceAutocompleteOptions as csao')
      .selectAll()
      .where(sql<string>`csao.type::TEXT`, '=', OptionType.COMPANY_SOURCE)
      .execute();

    const referredIds = listCompanySources
      .filter((c) => c.name === CONTACT_CHANNEL.REFERRED_SOLO)
      .map((c) => c.id);

    const goWithNewIds = listCompanySources
      .filter((c) => c.name === CONTACT_CHANNEL.REFERRED_WITH_NEW)
      .map((c) => c.id);

    const goWithOldIds = listCompanySources
      .filter((c) => c.name === CONTACT_CHANNEL.REFERRED_WITH_OLD)
      .map((c) => c.id);

    const data = await this.prismaRead.kysely
      // Step 1: valid_customers
      .with('validCustomers', (db) =>
        db.selectFrom('customerServiceCustomers')
          .select(['id', 'companySourceId', 'contactChannelId'])
          .where('name', 'not ilike', `%${TEST_NAME_REGEX}%`))
      .with('leadsCount', (db) =>
        db.selectFrom('customerServiceCustomers')
          .select(({ fn }) => [
            'contactChannelId',
            fn.countAll().as('leadCount'),
          ])
          .where('name', 'not ilike', `%${TEST_NAME_REGEX}%`)
          .where('createdAt', '>=', from)
          .where('createdAt', '<=', to)
          .groupBy('contactChannelId'))
      // Step 2: first_visits
      .with('firstVisits', (db) =>
        db.selectFrom('clinicServiceVisits as v')
          .innerJoin('validCustomers as c', 'c.id', 'v.customerId')
          .select([
            'v.id as visitId',
            'v.customerId',
            'c.companySourceId',
            'c.contactChannelId',
            'v.createdAt',
          ])
          .where('v.isActive', '=', true)
          .distinctOn(['v.customerId'])
          .orderBy(['v.customerId', 'v.createdAt asc']))
      .with('validFirstVisits', (db) =>
        db.selectFrom('firstVisits as v')
          .selectAll()
          .select([
            sql<Date>`DATE(v.created_at::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh')`.as('visitDate'),
          ])
          .where('v.createdAt', '>=', from)
          .where('v.createdAt', '<=', to))
      // Step 3: order_summary
      .with('orderSummary', (db) =>
        db.selectFrom('validFirstVisits as fv')
          .innerJoin('orderServiceOrders as o', 'o.visitId', 'fv.visitId')
          .innerJoin('orderServicePayments as p', 'p.orderId', 'o.id')
          .select([
            'fv.visitId',
            sql<Date>`DATE(MAX(p.created_at::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh'))`.as('paymentDate'),
            sql`
          SUM(
            CASE 
              WHEN o.order_type = 'SO' AND o.status IN ('PAID', 'EXPORTED') THEN o.total_amount
              WHEN o.order_type = 'SOR' AND o.status IN ('REFUNDED', 'IMPORTED') THEN -o.total_amount
              ELSE 0
            END
          )
        `.as('totalAmount'),
          ])
          .where(sql`o.status::text`, 'not in', [OrderStatus.CANCELED, OrderStatus.NEW])
          .$if(!!branchIds.length, (qb) => qb.where('o.branchId', 'in', branchIds))
          .$if(!!warehouseIds.length, (qb) => qb.where('o.warehouseId', 'in', warehouseIds))
          .where('p.createdAt', '>=', from)
          .where('p.createdAt', '<=', to)
          .groupBy(['fv.visitId']))
      // Step 4: finalMetrics
      .with('finalMetrics', (qb) =>
        qb.selectFrom('validFirstVisits as fv')
          .leftJoin('orderSummary as os', (join) =>
            join.onRef('os.visitId', '=', 'fv.visitId')
              .onRef('os.paymentDate', '=', 'fv.visitDate'))
          .select([
            'fv.contactChannelId',
            'fv.customerId',
            'fv.companySourceId',
            sql`COALESCE(os.total_amount, 0)`.as('totalAmount'),
            sql`CASE WHEN COALESCE(os.total_amount, 0) > 0 THEN 1 ELSE 0 END`.as('orderFlag'),
            sql`CASE WHEN os.total_amount > 0 THEN total_amount ELSE 0 END`.as('totalRevenue'),
            sql`CASE WHEN fv.company_source_id IN (${sql.join(goWithNewIds)}) THEN 1 ELSE 0 END`.as('goWithNewFlag'),
            sql`CASE WHEN fv.company_source_id IN (${sql.join(goWithOldIds)}) THEN 1 ELSE 0 END`.as('goWithOldFlag'),
            sql`CASE WHEN fv.company_source_id IN (${sql.join(referredIds)}) THEN 1 ELSE 0 END`.as('referredFlag'),
          ]))
      // Step 5: channelSummary
      .with('channelSummary', (qb) =>
        qb.selectFrom('finalMetrics')
          .select([
            sql<number>`COALESCE(contact_channel_id, 0)::int`.as('contactChannelId'),
            sql<number>`COUNT(distinct customer_id)::int`.as('visitCount'),
            sql<number>`SUM(order_flag)::int`.as('invoiceCount'),
            sql<number>`SUM(total_revenue)::bigint`.as('totalRevenue'),
            sql<number>`COUNT(DISTINCT CASE WHEN go_with_new_flag = 1 THEN customer_id END)::int`.as(
              'goWithNewCount'
            ),
            sql<number>`COUNT(DISTINCT CASE WHEN go_with_old_flag = 1 THEN customer_id END)::int`.as(
              'goWithOldCount'
            ),
            sql<number>`COUNT(DISTINCT CASE WHEN referred_flag = 1 THEN customer_id END)::int`.as(
              'referredCount'
            ),
          ])
          .groupBy('contactChannelId'))
      // Step 6: Final select
      .selectFrom('channelSummary as cs')
      .fullJoin('leadsCount as lc', 'lc.contactChannelId', 'cs.contactChannelId')
      .select([
        sql<number>`COALESCE(cs.contact_channel_id, lc.contact_channel_id, 1)`.as('contactChannelId'),
        'cs.visitCount',
        'cs.totalRevenue',
        'cs.invoiceCount',
        'cs.goWithNewCount',
        'cs.goWithOldCount',
        'cs.referredCount',
        'lc.leadCount',
      ])
      .orderBy('cs.visitCount', 'desc')
      .execute();

    const mergedData = data.reduce<ReportItem[]>((acc, one) => {
      const channelId = one.contactChannelId ?? 1;

      let existed = acc.find((item) => item.contactChannelId === channelId);

      if (existed) {
        existed.leadCount =
          Number(existed.leadCount) + Number(one.leadCount ?? 0);
        existed.visitCount =
          Number(existed.visitCount) + Number(one.visitCount ?? 0);
        existed.goWithNewCount =
          Number(existed.goWithNewCount) + Number(one.goWithNewCount ?? 0);
        existed.goWithOldCount =
          Number(existed.goWithOldCount) + Number(one.goWithOldCount ?? 0);
        existed.referredCount =
          Number(existed.referredCount) + Number(one.referredCount ?? 0);
        existed.invoiceCount =
          Number(existed.invoiceCount) + Number(one.invoiceCount ?? 0);
        existed.totalRevenue =
          Number(existed.totalRevenue) + Number(one.totalRevenue ?? 0);
      } else {
        acc.push({
          ...one,
          contactChannelId: channelId,
          leadCount: Number(one.leadCount ?? 0),
          visitCount: Number(one.visitCount ?? 0),
          goWithNewCount: Number(one.goWithNewCount ?? 0),
          goWithOldCount: Number(one.goWithOldCount ?? 0),
          referredCount: Number(one.referredCount ?? 0),
          invoiceCount: Number(one.invoiceCount ?? 0),
          totalRevenue: Number(one.totalRevenue ?? 0),
        });
      }

      return acc;
    }, []);

    const dataMap = new Map(
      mergedData?.map((item) => [item.contactChannelId, item]) || []
    );

    const reportData = listContactChannels.map((channel) => {
      const item = dataMap.get(channel.id);

      return {
        platformId,
        date: from,
        contactChannelId: channel.id,
        contactChannelName: channel.name,
        leadsCount: item?.leadCount || 0,
        visitCount: Number(item?.visitCount) || 0,
        goWithNewCount: Number(item?.goWithNewCount) || 0,
        goWithOldCount: Number(item?.goWithOldCount) || 0,
        referredCustomerCount: Number(item?.referredCount) || 0,
        invoiceCount: Number(item?.invoiceCount) || 0,
        firstOrderRevenue: Number(item?.totalRevenue) || 0,
      };
    });

    return reportData;
  }

  async reportContactChannel(platformId: number, filter: FilterReportContactChannelParams) {
    const { from, to, } = filter;

    const listContactChannels = await this.prismaRead.kysely
      .selectFrom('customerServiceAutocompleteOptions as csao')
      .selectAll()
      .where(sql<string>`csao.type::TEXT`, '=', OptionType.CONTACT_CHANNEL)
      .execute();

    const leadsCounts = await this.prismaRead.kysely
      .selectFrom('customerServiceCustomers as csc')
      .leftJoin('customerServiceAutocompleteOptions as csao', 'csao.id', 'csc.contactChannelId')
      .select([
        'csc.platformId',
        'csc.contactChannelId',
        'csao.name as contactChannelName',
        sql<number>`COUNT(DISTINCT csc.id)`.as('leadsCount'),
      ])
      .where('csc.createdAt', '>=', from)
      .where('csc.createdAt', '<', to)
      .where('csc.platformId', '=', platformId)
      .where('csc.name', 'not ilike', TEST_NAME_REGEX)
      .groupBy(['csc.contactChannelId', 'csao.name', 'csc.platformId'])
      .execute();

    const invoiceCounts = await this.prismaRead.kysely
      .with('customerOrders', (db) =>
        db
          .selectFrom('customerServiceCustomers as csc')
          .leftJoin('orderServiceOrders as oso', 'csc.id', 'oso.customerId')
          .select([
            'csc.id as customerId',
            'csc.contactChannelId',
            'oso.id as orderId',
            'oso.status as orderStatus',
            'oso.createdAt as orderCreatedAt',
            sql<number>`ROW_NUMBER() OVER (PARTITION BY csc.id ORDER BY oso.created_at ASC)`.as('orderRank'),
          ])
          .where('csc.createdAt', '>=', from)
          .where('csc.createdAt', '<', to)
          .where('csc.platformId', '=', platformId)
          .where(sql<string>`CAST(oso.status AS TEXT)`, 'in', [OrderStatus.PAID, OrderStatus.EXPORTED])
          .where('csc.name', 'not ilike', TEST_NAME_REGEX)
          .where((qb) => qb.or([
            qb.eb('oso.branchId', 'not in', TEST_BRANCH_IDS),
            qb.eb('oso.branchId', 'is', null),
          ]))
          .where((qb) => qb.or([
            qb.eb('oso.warehouseId', 'not in', TEST_WAREHOUSE_IDS),
            qb.eb('oso.warehouseId', 'is', null),
          ])))
      .with('firstOrders', (db) =>
        db
          .selectFrom('customerOrders')
          .selectAll()
          .where('orderRank', '=', 1))
      .selectFrom('firstOrders')
      .select([
        'contactChannelId',
        sql<number>`COUNT(DISTINCT customer_id)`.as('invoiceCount'),
      ])
      .groupBy('contactChannelId')
      .execute();

    const firstOrderRevenues = await this.prismaRead.kysely
      .with('customerOrders', (db) =>
        db
          .selectFrom('customerServiceCustomers as csc')
          .leftJoin('orderServiceOrders as oso', 'csc.id', 'oso.customerId')
          .select([
            'csc.id as customerId',
            'csc.contactChannelId',
            'oso.id as orderId',
            'oso.status as orderStatus',
            'oso.createdAt as orderCreatedAt',
            sql<number>`ROW_NUMBER() OVER (PARTITION BY csc.id ORDER BY oso.created_at ASC)`.as('orderRank'),
          ])
          .where('csc.createdAt', '>=', from)
          .where('csc.createdAt', '<', to)
          .where('csc.platformId', '=', platformId)
          .where(sql<string>`CAST(oso.status AS TEXT)`, 'in', [OrderStatus.PAID, OrderStatus.EXPORTED])
          .where('csc.name', 'not ilike', TEST_NAME_REGEX)
          .where((qb) => qb.or([
            qb.eb('oso.branchId', 'not in', TEST_BRANCH_IDS),
            qb.eb('oso.branchId', 'is', null),
          ]))
          .where((qb) => qb.or([
            qb.eb('oso.warehouseId', 'not in', TEST_WAREHOUSE_IDS),
            qb.eb('oso.warehouseId', 'is', null),
          ])))
      .with('firstOrders', (db) =>
        db
          .selectFrom('customerOrders')
          .selectAll()
          .where('orderRank', '=', 1))
      .with('paymentsSummary', (db) =>
        db
          .selectFrom('firstOrders as fo')
          .leftJoin('orderServicePayments as osp', 'fo.orderId', 'osp.orderId')
          .select([
            'fo.contactChannelId',
            sql<string>`CAST(SUM(osp.amount) AS VARCHAR)`.as('totalPayment'),
          ])
          .where((qb) => qb.or([
            qb.eb('osp.paymentMethodId', '<>', 44),
            qb.eb('osp.paymentMethodId', 'is', null),
          ]))
          .groupBy('fo.contactChannelId'))
      .selectFrom('paymentsSummary as ps')
      .select([
        'ps.contactChannelId',
        'ps.totalPayment as firstOrderRevenue',
      ])
      .execute();

    const reportData = leadsCounts?.map((item) => {
      if (item.contactChannelId === null) {
        const invoiceCount = invoiceCounts?.find((i) => i.contactChannelId === null);
        const firstOrderRevenue = firstOrderRevenues?.find((i) => i.contactChannelId === null);

        return {
          platformId: item.platformId,
          contactChannelId: item.contactChannelId,
          contactChannelName: item.contactChannelName,
          leadsCount: item.leadsCount,
          invoiceCount: invoiceCount?.invoiceCount || 0,
          firstOrderRevenue: firstOrderRevenue?.firstOrderRevenue || 0,
        };
      }
      const invoiceCount = invoiceCounts?.find((i) => i.contactChannelId === item.contactChannelId);
      const firstOrderRevenue = firstOrderRevenues?.find((i) => i.contactChannelId === item.contactChannelId);

      return {
        platformId: item.platformId,
        contactChannelId: item.contactChannelId,
        contactChannelName: item.contactChannelName,
        leadsCount: item.leadsCount,
        invoiceCount: invoiceCount?.invoiceCount || 0,
        firstOrderRevenue: firstOrderRevenue?.firstOrderRevenue || 0,
      };
    });

    const customData = listContactChannels.map((item) => {
      if (item.id === UNKNOWN_CONTACT_CHANNEL_ID) {
        const record = reportData?.find((i) => i.contactChannelId === item.id);
        const unknownRecord = reportData?.find((i) => i.contactChannelId === null);

        return {
          platformId: item.platformId,
          contactChannelId: item.id,
          contactChannelName: item.name,
          leadsCount: (Number(unknownRecord?.leadsCount) || 0) + (Number(record?.leadsCount) || 0),
          invoiceCount: (Number(unknownRecord?.invoiceCount) || 0) + (Number(record?.invoiceCount) || 0),
          firstOrderRevenue: (Number(unknownRecord?.firstOrderRevenue) || 0) + (Number(record?.firstOrderRevenue) || 0),
        };
      }

      const record = reportData?.find((i) => i.contactChannelId === item.id);

      if (!record) {
        return {
          platformId: item.platformId,
          contactChannelId: item.id,
          contactChannelName: item.name,
          leadsCount: 0,
          invoiceCount: 0,
          firstOrderRevenue: 0,
        };
      }

      return {
        platformId: item.platformId,
        contactChannelId: item.id,
        contactChannelName: item.name,
        leadsCount: Number(record.leadsCount),
        invoiceCount: Number(record.invoiceCount),
        firstOrderRevenue: Number(record.firstOrderRevenue),
      };
    }).sort((a, b) => b.leadsCount - a.leadsCount);

    return customData;
  }

  async findContactChannel(platformId: number, filter: FilterReportContactChannelDto) {
    return this.prismaService.kysely
      .selectFrom('reportServiceContactChannels as rsrs')
      .where('rsrs.platformId', '=', platformId)
      .$if(!!filter.from, (qb) => qb.where('rsrs.date', '>=', filter.from))
      .$if(!!filter.to, (qb) => qb.where('rsrs.date', '<', filter.to))
      .select(
        [
          'rsrs.contactChannelId',
          'rsrs.contactChannelName',
          sql<number>`SUM(rsrs.leads_count)`.as('leadsCount'),
          sql<number>`SUM(rsrs.visit_count)`.as('visitCount'),
          sql<number>`SUM(rsrs.invoice_count)`.as('invoiceCount'),
          sql<number>`SUM(rsrs.go_with_old_count)`.as('goWithOldCount'),
          sql<number>`SUM(rsrs.go_with_new_count)`.as('goWithNewCount'),
          sql<number>`SUM(rsrs.referred_customer_count)`.as('referredCustomerCount'),
          sql<number>`CAST(SUM(rsrs.first_order_revenue) AS BIGINT)`.as('firstOrderRevenue') as any,
        ],
      )
      .groupBy(['rsrs.contactChannelId', 'rsrs.contactChannelName'])
      .execute();
  }

  async reportCompanySource(platformId: number, filter: DateRangeDto, testBranchId: number) {
    const { from, to } = filter;

    const listCompanySources = await this.prismaRead.kysely
      .selectFrom('customerServiceAutocompleteOptions as csao')
      .selectAll()
      .where(sql<string>`csao.type::TEXT`, '=', OptionType.COMPANY_SOURCE)
      .execute();

    const leadsCounts = await this.prismaRead.kysely
      .selectFrom('customerServiceCustomers as csc')
      .leftJoin('customerServiceAutocompleteOptions as csao', 'csao.id', 'csc.companySourceId')
      .select([
        'csc.platformId',
        'csc.companySourceId',
        'csao.name as companySourceName',
        sql<number>`COUNT(DISTINCT csc.id)`.as('leadsCount'),
      ])
      .where('csc.createdAt', '>=', from)
      .where('csc.createdAt', '<', to)
      .where('csc.platformId', '=', platformId)
      .where('csc.name', 'not ilike', TEST_NAME_REGEX)
      .groupBy(['csc.companySourceId', 'csao.name', 'csc.platformId'])
      .execute();

    const invoiceCounts = await this.prismaRead.kysely
      .with('customerOrders', (db) =>
        db
          .selectFrom('customerServiceCustomers as csc')
          .leftJoin('orderServiceOrders as oso', 'csc.id', 'oso.customerId')
          .select([
            'csc.id as customerId',
            'csc.companySourceId',
            'oso.id as orderId',
            'oso.status as orderStatus',
            'oso.createdAt as orderCreatedAt',
            sql<number>`ROW_NUMBER() OVER (PARTITION BY csc.id ORDER BY oso.created_at ASC)`.as('orderRank'),
          ])
          .where('csc.createdAt', '>=', from)
          .where('csc.createdAt', '<', to)
          .where('csc.platformId', '=', platformId)
          .where(sql<string>`CAST(oso.status AS TEXT)`, 'in', [OrderStatus.PAID, OrderStatus.EXPORTED])
          .where('csc.name', 'not ilike', TEST_NAME_REGEX)
          .where((qb) => qb.or([
            qb.eb('oso.branchId', 'not in', TEST_BRANCH_IDS),
            qb.eb('oso.branchId', 'is', null),
          ]))
          .where((qb) => qb.or([
            qb.eb('oso.warehouseId', 'not in', TEST_WAREHOUSE_IDS),
            qb.eb('oso.warehouseId', 'is', null),
          ])))
      .with('firstOrders', (db) =>
        db
          .selectFrom('customerOrders')
          .selectAll()
          .where('orderRank', '=', 1))
      .selectFrom('firstOrders')
      .select([
        'companySourceId',
        sql<number>`COUNT(DISTINCT customer_id)`.as('invoiceCount'),
      ])
      .groupBy('companySourceId')
      .execute();

    const firstOrderRevenues = await this.prismaRead.kysely
      .with('customerOrders', (db) =>
        db
          .selectFrom('customerServiceCustomers as csc')
          .leftJoin('orderServiceOrders as oso', 'csc.id', 'oso.customerId')
          .select([
            'csc.id as customerId',
            'csc.companySourceId',
            'oso.id as orderId',
            'oso.status as orderStatus',
            'oso.createdAt as orderCreatedAt',
            sql<number>`ROW_NUMBER() OVER (PARTITION BY csc.id ORDER BY oso.created_at ASC)`.as('orderRank'),
          ])
          .where('csc.createdAt', '>=', from)
          .where('csc.createdAt', '<', to)
          .where('csc.platformId', '=', platformId)
          .where(sql<string>`CAST(oso.status AS TEXT)`, 'in', [OrderStatus.PAID, OrderStatus.EXPORTED])
          .where('csc.name', 'not ilike', TEST_NAME_REGEX)
          .where((qb) => qb.or([
            qb.eb('oso.branchId', 'not in', TEST_BRANCH_IDS),
            qb.eb('oso.branchId', 'is', null),
          ]))
          .where((qb) => qb.or([
            qb.eb('oso.warehouseId', 'not in', TEST_WAREHOUSE_IDS),
            qb.eb('oso.warehouseId', 'is', null),
          ])))
      .with('firstOrders', (db) =>
        db
          .selectFrom('customerOrders')
          .selectAll()
          .where('orderRank', '=', 1))
      .with('paymentsSummary', (db) =>
        db
          .selectFrom('firstOrders as fo')
          .leftJoin('orderServicePayments as osp', 'fo.orderId', 'osp.orderId')
          .select([
            'fo.companySourceId',
            sql<string>`CAST(SUM(osp.amount) AS VARCHAR)`.as('totalPayment'),
          ])
          .where((qb) => qb.or([
            qb.eb('osp.paymentMethodId', '<>', 44),
            qb.eb('osp.paymentMethodId', 'is', null),
          ]))
          .groupBy('fo.companySourceId'))
      .selectFrom('paymentsSummary as ps')
      .select([
        'ps.companySourceId',
        'ps.totalPayment as firstOrderRevenue',
      ])
      .execute();

    const reportData = leadsCounts?.map((item) => {
      if (item.companySourceId === null) {
        const invoiceCount = invoiceCounts?.find((i) => i.companySourceId === null);
        const firstOrderRevenue = firstOrderRevenues?.find((i) => i.companySourceId === null);

        return {
          platformId: item.platformId,
          companySourceId: item.companySourceId,
          companySourceName: item.companySourceName,
          leadsCount: item.leadsCount,
          invoiceCount: invoiceCount?.invoiceCount || 0,
          firstOrderRevenue: firstOrderRevenue?.firstOrderRevenue || 0,
        };
      }
      const invoiceCount = invoiceCounts?.find((i) => i.companySourceId === item.companySourceId);
      const firstOrderRevenue = firstOrderRevenues?.find((i) => i.companySourceId === item.companySourceId);

      return {
        platformId: item.platformId,
        companySourceId: item.companySourceId,
        companySourceName: item.companySourceName,
        leadsCount: item.leadsCount,
        invoiceCount: invoiceCount?.invoiceCount || 0,
        firstOrderRevenue: firstOrderRevenue?.firstOrderRevenue || 0,
      };
    });

    const customData = listCompanySources.map((item) => {
      if (item.id === UNKNOWN_COMPANY_SOURCE_ID) {
        const record = reportData?.find((i) => i.companySourceId === item.id);
        const unknownRecord = reportData?.find((i) => i.companySourceId === null);

        return {
          platformId: item.platformId,
          companySourceId: item.id,
          companySourceName: item.name,
          leadsCount: (Number(unknownRecord?.leadsCount) || 0) + (Number(record?.leadsCount) || 0),
          invoiceCount: (Number(unknownRecord?.invoiceCount) || 0) + (Number(record?.invoiceCount) || 0),
          firstOrderRevenue: (Number(unknownRecord?.firstOrderRevenue) || 0) + (Number(record?.firstOrderRevenue) || 0),
        };
      }

      const record = reportData?.find((i) => i.companySourceId === item.id);

      if (!record) {
        return {
          platformId: item.platformId,
          companySourceId: item.id,
          companySourceName: item.name,
          leadsCount: 0,
          invoiceCount: 0,
          firstOrderRevenue: 0,
        };
      }

      return {
        platformId: item.platformId,
        companySourceId: item.id,
        companySourceName: item.name,
        leadsCount: Number(record.leadsCount),
        invoiceCount: Number(record.invoiceCount),
        firstOrderRevenue: Number(record.firstOrderRevenue),
      };
    }).sort((a, b) => b.leadsCount - a.leadsCount);
    return customData;
  }

  async findCompanySource(platformId: number, filter: FilterReportCompanySourceDto) {
    return this.prismaService.kysely
      .selectFrom('reportServiceCompanySources as rsrs')
      .where('rsrs.platformId', '=', platformId)
      .$if(!!filter.from, (qb) => qb.where('rsrs.date', '>=', filter.from))
      .$if(!!filter.to, (qb) => qb.where('rsrs.date', '<=', filter.to))
      .select(
        [
          'rsrs.companySourceId',
          'rsrs.companySourceName',
          sql<number>`SUM(rsrs.leads_count)`.as('totalLeadsCount') as any,
          sql<number>`SUM(rsrs.invoice_count)`.as('totalInvoiceCount') as any,
          sql<number>`CAST(SUM(rsrs.first_order_revenue) AS BIGINT)`.as('totalFirstOrderRevenue') as any,
        ],
      )
      .groupBy(['rsrs.companySourceId', 'rsrs.companySourceName'])
      .execute();
  }

  async calculateVipByToday(platformId: number, branchIds?: number[]) {
    const today = moment().tz(TIMEZONE_VN).clone().startOf('days')
      .toDate();
    const tomorrow = moment().tz(TIMEZONE_VN).add(1, 'days').clone()
      .startOf('days')
      .toDate();

    return this.prismaService.kysely
      .with('filteredPayments', (db) =>
        db.selectFrom('orderServicePayments as osp')
          .select([
            'osp.orderId as orderId',
            sql`MAX("osp"."created_at")`.as('paymentDate'),
          ])
          .groupBy('osp.orderId')
          .where('osp.platformId', '=', platformId)
          .having(sql`MAX("osp"."created_at")`, '>=', today)
          .having(sql`MAX("osp"."created_at")`, '<', tomorrow))
      .with('vipTransactions', (db) =>
        db.selectFrom('orderServiceOrders as oso')
          .innerJoin('orderServiceItems as osi', 'osi.orderId', 'oso.id')
          .innerJoin('reportServiceVipServices as rsvs', 'rsvs.productId', 'osi.productId')
          .innerJoin('filteredPayments as fp', 'fp.orderId', 'oso.id')
          .select([
            'oso.customerId',
            'oso.code',
            'oso.referenceCode',
            'oso.branchId',
            sql<string>`CAST(oso.status AS TEXT)`.as('status'),
            sql<string>`CAST(oso.order_type AS TEXT)`.as('orderType'),
            'osi.quantity',
            'rsvs.type as vipTypeId',
            'fp.paymentDate',
          ])
          .$if(!!branchIds && branchIds?.length > 0, (qb) => qb.where('oso.branchId', 'in', branchIds))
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
      .leftJoin('reportServiceVipServiceTypes as rsvst', 'rsvst.id', 'vipQuantities.vipTypeId')
      .where('netQuantity', '>', 0)
      .select([
        'rsvst.name as vipTypeName',
        'rsvst.id as vipTypeId',
        sql<number>`CAST(COUNT(DISTINCT customer_id) AS INTEGER)`.as('count'),
        'branch.id as branchId',
        'branch.name as branchName',
      ])
      .groupBy(['date', 'branch.id', 'branch.name', 'rsvst.name', 'rsvst.id'])
      .execute();
  }

  async getReportVip(platformId: number, filter: FilterReportVipDto) {
    return this.prismaService.kysely
      .selectFrom('reportServiceVips as rsv')
      .leftJoin('reportServiceVipServiceTypes as rsvst', 'rsvst.id', 'rsv.vipTypeId')
      .where('rsv.platformId', '=', platformId)
      .$if(!!filter.branchIds, (qb) => qb.where('rsv.branchId', 'in', filter.branchIds))
      .$if(!!filter.from, (qb) => qb.where('rsv.date', '>=', filter.from))
      .$if(!!filter.to, (qb) => qb.where('rsv.date', '<', filter.to))
      .select([
        'rsv.branchId',
        'rsv.branchName',
        'rsv.vipTypeId',
        'rsvst.id as vipTypeId',
        'rsvst.name as vipTypeName',
        sql<number>`CAST(SUM(rsv.count) AS INTEGER)`.as('count'),
      ])
      .groupBy(['rsv.branchId', 'rsv.branchName', 'rsv.vipTypeId', 'rsvst.id', 'rsvst.name'])
      .execute();
  }
}
