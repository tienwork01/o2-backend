import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import {
  CategoryType, FormType, OptionType,
  OrderStatus,
  OrderType, Prisma, ProductGroup, PromotionType, ServiceUsage, UserType,
} from '@prisma/client';
import * as cron from 'node-cron';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';

import {
  ExportTypeNames,
  ImportTypeNames,
  NEW_MEDICAL_EXAMINATION_BOOK_LOGIC_EFFECTIVE_DATE,
  PAYMENT_METHODS, PRODUCT_GROUPS, PROMOTION_TYPE_NAMES, REPURCHASE_THRESHOLDS, TEST_BRANCH_IDS, TEST_WAREHOUSE_IDS,
} from '@n-constants';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { PrismaReportService } from '@n-database/prisma/prisma-report.service';
import { PrismaService } from '@n-database/prisma/prisma.service';
import {
  recipeCommissionRate,
} from '@n-modules/report-service/reports.recipe';
import {
  allRecordsCondition,
  chunkArray,
  logger,
  updateMultiLineValues,
} from '@n-utils';
import { sql } from 'kysely';
import { jsonArrayFrom, jsonObjectFrom } from 'kysely/helpers/postgres';
import moment from 'moment-timezone';
import { ReportJobRepository } from './report-job.repository';
import { ReportJobService } from './report-job.service';
import { ReportManagementScriptRepository } from './report-management-script.repository';
import { ReportMonitor } from './report.monitor';
import { VipService } from './vip-service.service';
import { Queue } from 'bullmq';
import { InjectQueue } from '@nestjs/bullmq';

type CustomerLastPurchases = {
  customer_id: number;
  customer_name: string;
  customer_phone: string;
  branch_id: number;
  branch_name: string;
  order_code: string;
  product_quantity: number;
  product_id: number;
  product_name: string;
  routine_id?: number;
  routine_value?: string;
  estimated_usage_time: number;
  last_purchase_date: Date;
  used_days: number;
};

@Injectable()
export class ReportJob implements OnModuleInit {
  private readonly logger = logger({
    infoFile: 'jobs-info.log',
    errorFile: 'jobs-error.log',
  });

  private readonly platformId = 1;

  constructor(
    private readonly prismaService: PrismaService,
    private readonly prismaWrite: PrismaService,
    private readonly prismaRead: PrismaReportService,
    private readonly reportService: ReportJobService,
    private readonly reportsRepository: ReportJobRepository,
    private readonly vipService: VipService,
    private readonly reportManagementScriptRepository: ReportManagementScriptRepository,
    private readonly reportMonitor: ReportMonitor,
    @InjectQueue('update-report') private reportQueue: Queue,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) { }

  private timezone = TIMEZONE_VN;

  getDateRange() {
    const startTime = moment.tz('2025-12-01', this.timezone);
    const endTime = moment.tz('2025-12-10', this.timezone);

    const dates = [];
    const currentDate = startTime.clone();
    while (currentDate.isSameOrBefore(endTime)) {
      dates.push(currentDate.clone());
      currentDate.add(1, 'days');
    }

    return dates.reverse();
  }

  async onModuleInit() {
    if (process.env.RUN_IMMEDIATELY === 'true') {
      const dates = this.getDateRange();
      // eslint-disable-next-line no-restricted-syntax
      for (const date of dates) {
        this.logger.info(`Processing report for date: ${date.toISOString().split('T')[0]}`);
        const startDay = date.clone().startOf('day').toDate();
        const endDay = date.clone().endOf('day').toDate();
        const dataFormat = date.clone().startOf('day').format('YYYY-MM-DD');
        await this.reportServiceWarehouseInventory(startDay, endDay);
      }
    }

    // Báo cáo doanh thu, báo cáo quản trị - 00:02
    if (process.env.REVENUE_REPORT === 'true') {
      cron.schedule('2 8-23 * * *', async () => {
        const now = moment.tz(this.timezone);
        const currentHour = now.hour();

        let revenueStartDay: Date;
        let revenueEndDay: Date;

        if (currentHour === 8) {
          // Trường hợp đặc biệt: 8h -> lấy từ 0h -> 8h
          revenueStartDay = moment.tz(this.timezone).clone().startOf('day').toDate();
          revenueEndDay = moment.tz(this.timezone).clone().hour(8).startOf('hour')
            .toDate();
        } else {
          // Các giờ khác: lấy từ giờ trước -> giờ hiện tại
          revenueStartDay = moment.tz(this.timezone).clone().subtract(3, 'hour').startOf('hour')
            .toDate();
          revenueEndDay = moment.tz(this.timezone).clone().startOf('hour').toDate();
        }

        const revenueDate = now.clone().format('YYYY-MM-DD');

        this.logger.info(
          `Running revenue report for hour ${currentHour}`,
          revenueStartDay.toISOString(),
          revenueEndDay.toISOString(),
          revenueDate,
        );

        await this.reportMisa(revenueStartDay, revenueEndDay);

        this.logger.info('Revenue report generated successfully');
      }, {
        timezone: this.timezone,
      });

      cron.schedule('02 0 * * *', async () => {
        const revenueStartDay = moment.tz(this.timezone).clone().subtract(1, 'day').startOf('day')
          .toDate();
        const revenueEndDay = moment.tz(this.timezone).clone().subtract(1, 'day').endOf('day')
          .toDate();
        const revenueDate = moment.tz(this.timezone).clone().subtract(1, 'day').startOf('day')
          .format('YYYY-MM-DD');
        this.logger.info('Running revenue report', revenueStartDay.toISOString().split('T')[0], revenueEndDay.toISOString().split('T')[0], revenueDate);
        await this.executeRevenueReport(revenueStartDay, revenueEndDay, revenueDate);
        await this.executeManagementReport(revenueStartDay, revenueEndDay);
        await this.executeMisaKioskVietReport(revenueStartDay, revenueEndDay);
        this.logger.info('Revenue report generated successfully');
      }, {
        timezone: this.timezone,
      });
    }

    // Báo cáo nhập xuất tồn - 00:10
    if (process.env.REPORT_SUMMARY === 'true') {
      cron.schedule('20 0 * * *', async () => {
        const reportSummaryStartDay = moment.tz(this.timezone).clone().subtract(1, 'day').startOf('day')
          .toDate();
        const reportSummaryEndDay = moment.tz(this.timezone).clone().subtract(1, 'day').endOf('day')
          .toDate();
        this.logger.info('Running report summary', reportSummaryStartDay.toISOString().split('T')[0], reportSummaryEndDay.toISOString().split('T')[0]);
        await this.reportMonitor.observeJob({
          callback: () => this.reportServiceWarehouseInventory(reportSummaryStartDay, reportSummaryEndDay),
          queryParams: {
            startDay: reportSummaryStartDay,
            endDay: reportSummaryEndDay,
          },
        });
        this.logger.info('Report summary generated successfully');

        // await this.reportMonitor.observeJob({
        //   callback: () => this.reportServiceWarehouseInventoryBarcode(reportSummaryStartDay, reportSummaryEndDay),
        //   queryParams: {
        //     startDay: reportSummaryStartDay,
        //     endDay: reportSummaryEndDay,
        //   },
        // });
        // this.logger.info('Report inventory barcode generated successfully');
      }, {
        timezone: this.timezone,
      });

      cron.schedule('40 11,23 * * *', async () => {
        await this.reportMonitor.observeJob({
          callback: () => this.deleteReportServiceWarehouseInventory(),
          queryParams: {},
        });
        this.logger.info('Delete report summary generated successfully');
      }, {
        timezone: this.timezone,
      });
    }

    // Báo cáo hoa hồng
    if (process.env.COMMISSION_REPORT === 'true') {
      // Báo cáo hoa hồng every 10 minutes
      cron.schedule('*/10 8-23 * * *', async () => {
        const commissionStartDay = moment.tz(this.timezone).clone().startOf('day')
          .toDate();
        const commissionEndDay = moment.tz(this.timezone).clone().endOf('day')
          .toDate();
        this.logger.info('Running commission report', commissionStartDay.toISOString().split('T')[0], commissionEndDay.toISOString().split('T')[0]);
        await this.executeCommissionReport(commissionStartDay, commissionEndDay);
        this.logger.info('Commission report generated successfully');
      }, {
        timezone: this.timezone,
      });

      cron.schedule('00 01 * * *', async () => {
        const commissionStartDay = moment.tz(this.timezone).clone().subtract(1, 'day').startOf('day')
          .toDate();
        const commissionEndDay = moment.tz(this.timezone).clone().subtract(1, 'day').endOf('day')
          .toDate();
        this.logger.info('Running commission report', commissionStartDay.toISOString().split('T')[0], commissionEndDay.toISOString().split('T')[0]);
        await this.executeCommissionReport(commissionStartDay, commissionEndDay);
        this.logger.info('Commission report generated successfully');
      }, {
        timezone: this.timezone,
      });

      // Báo cáo đánh giá - 00:15
      cron.schedule('15 0 * * *', async () => {
        const updateRatingStartDay = moment.tz(this.timezone).clone().subtract(1, 'day').startOf('day')
          .toDate();
        const updateRatingEndDay = moment.tz(this.timezone).clone().startOf('day')
          .toDate();
        this.logger.info('Running update rating report clinic usage', updateRatingStartDay.toISOString().split('T')[0], updateRatingEndDay.toISOString().split('T')[0]);
        await this.reportMonitor.observeJob({
          callback: () => this.updateRatingReportClinicUsage(updateRatingStartDay, updateRatingEndDay),
          queryParams: {
            startDay: updateRatingStartDay,
            endDay: updateRatingEndDay,
          },
        });
        this.logger.info('Update rating report clinic usage generated successfully');
      }, {
        timezone: this.timezone,
      });
    }

    if (process.env.CUSTOMER_REPORT === 'true') {
      // Báo cáo khách hàng - 00:30
      cron.schedule('30 0 * * *', async () => {
        const executeCustomerStartDay = moment.tz(this.timezone).clone().subtract(1, 'day').startOf('day')
          .toDate();
        const executeCustomerEndDay = moment.tz(this.timezone).clone().subtract(1, 'day').endOf('day')
          .toDate();
        this.logger.info('Running customer report', executeCustomerStartDay.toISOString().split('T')[0], executeCustomerEndDay.toISOString().split('T')[0]);
        await this.executeCustomerReport(executeCustomerStartDay, executeCustomerEndDay);
        this.logger.info('Customer report generated successfully');
      }, {
        timezone: this.timezone,
      });

      // // Refresh customer last repurchases - 23:59
      // cron.schedule('59 23 * * *', async () => {
      //   this.logger.info('Running refresh customer last repurchases');
      //   await this.reportMonitor.observeJob({
      //     callback: () => this.refreshCustomerLastRepurchases(),
      //     queryParams: undefined,
      //   });
      //   this.logger.info('Refresh customer last repurchases generated successfully');
      // }, {
      //   timezone: this.timezone,
      // });

      cron.schedule('30 2 * * *', async () => {
        this.logger.info('Running refresh customer late arrival');
        await this.reportMonitor.observeJob({
          callback: () => this.refreshCustomerLateArrival(),
          queryParams: undefined,
        });
        this.logger.info('Refresh customer late arrival generated successfully');
      }, {
        timezone: this.timezone,
      });
    }
  }

  async refreshCustomerLastRepurchases() {
    // Refresh materialized view
    await this.prismaWrite.$queryRaw`SELECT refresh_product_repurchase_stats();`;
    this.logger.info('Refreshed customer last repurchases view');
  }

  async refreshCustomerLateArrival() {
    await this.prismaWrite.$transaction(async (tx) => {
      await tx.$executeRawUnsafe('SET statement_timeout TO 300000');
      await tx.$queryRaw`SELECT refresh_mv_customer_late_arrival();`;
      await tx.$executeRawUnsafe('SET statement_timeout TO 120000');
    }, {
      timeout: 300000,
      maxWait: 120000,
    });
    this.logger.info('Refreshed customer late arrival view');
  }

  async executeAllReport(startDay: Date, endDay: Date, date: string) {
    await this.executeRevenueReport(startDay, endDay, date);
    await this.executeMisaKioskVietReport(startDay, endDay);
    await this.executeCommissionReport(startDay, endDay);
    await this.executeCustomerReport(startDay, endDay);
    await this.executeManagementReport(startDay, endDay);
  }

  async executeRevenueReport(startDay: Date, endDay: Date, date: string) {
    const revenueReports = [
      {
        callback: () => this.reportRevenueByOrder(startDay, endDay),
        queryParams: {
          startDay,
          endDay,
        },
      },
      {
        callback: () => this.generateRevenueReportByPayment(startDay, endDay, date),
        queryParams: {
          startDay,
          endDay,
          data: date,
        },
      },
      {
        callback: () => this.generateDailyRevenueReportByProduct(startDay, endDay, date),
        queryParams: {
          startDay,
          endDay,
          data: date,
        },
      },
      {
        callback: () => this.reportMedicalExaminationBook(startDay, endDay),
        queryParams: {
          startDay,
          endDay,
        },
      },
      {
        callback: () => this.reportMedicine(startDay, endDay),
        queryParams: {
          startDay,
          endDay,
        },
      },
    ];

    // eslint-disable-next-line no-restricted-syntax
    for (const report of revenueReports) {
      await this.reportMonitor.observeJob(report);
    }
  }

  async executeCustomerReport(startDay: Date, endDay: Date) {
    const customerReports = [
      {
        callback: () => this.reportOutpatient(startDay, endDay),
        queryParams: {
          startDay,
          endDay,
        },
      },
      {
        callback: () => this.reportNewCustomers(startDay, endDay),
        queryParams: {
          startDay,
          endDay,
        },
      },
      {
        callback: () => this.reportNewReferredCustomers(startDay, endDay),
        queryParams: {
          startDay,
          endDay,
        },
      },
      {
        callback: () => this.reportServedStaff(startDay, endDay),
        queryParams: {
          startDay,
          endDay,
        },
      },
      {
        callback: () => this.reportCustomerByStaffAssignments(startDay, endDay),
        queryParams: {
          startDay,
          endDay,
        },
      },
      {
        callback: () => this.reportCustomersByArrivalTime(startDay, endDay),
        queryParams: {
          startDay,
          endDay,
        },
      },
      {
        callback: () => this.reportUsageVipService(startDay, endDay),
        queryParams: {
          startDay,
          endDay,
        },
      },
      {
        callback: () => this.reportProductRepurchaseReminder(startDay, endDay),
        queryParams: {
          startDay,
          endDay,
        },
      },
    ];

    // eslint-disable-next-line no-restricted-syntax
    for (const report of customerReports) {
      await this.reportMonitor.observeJob(report);
    }
  }

  async executeCommissionReport(startDay: Date, endDay: Date) {
    const commissionReports = [
      {
        callback: () => this.reportCommissionOfFirstOrder(startDay, endDay),
        queryParams: {
          startDay,
          endDay,
        },
      },
      {
        callback: () => this.reportStaffCommissionByOrder(startDay, endDay),
        queryParams: {
          startDay,
          endDay,
        },
      },
      {
        callback: () => this.reportClinicUsage(startDay, endDay),
        queryParams: {
          startDay,
          endDay,
        },
      },
      {
        callback: () => this.reportCommissionRevenueConsultant(startDay, endDay),
        queryParams: {
          startDay,
          endDay,
        },
      },
      {
        callback: () => this.vipService.reportIndirectType3Type4(startDay, endDay),
        queryParams: {
          startDay,
          endDay,
        },
      },
    ];

    // eslint-disable-next-line no-restricted-syntax
    for (const report of commissionReports) {
      await this.reportMonitor.observeJob(report);
    }
  }

  async executeMisaKioskVietReport(startDay: Date, endDay: Date) {
    const misaKioskReports = [
      {
        callback: () => this.reportKioskVietNewCustomers(startDay, endDay),
        queryParams: {
          startDay,
          endDay,
        },
      },
      {
        callback: () => this.reportKioskVietExport(startDay, endDay),
        queryParams: {
          startDay,
          endDay,
        },
      },
      {
        callback: () => this.reportKioskVietStock(),
        queryParams: {
          startDay,
          endDay,
        },
      },
      {
        callback: () => this.reportMisa(startDay, endDay),
        queryParams: {
          startDay,
          endDay,
        },
      },
    ];

    // eslint-disable-next-line no-restricted-syntax
    for (const report of misaKioskReports) {
      await this.reportMonitor.observeJob(report);
    }
  }

  async executeManagementReport(startDay: Date, endDay: Date) {
    const managementReports = [
      {
        callback: () => this.reportManagementScriptRepository.reportContactChannel(startDay, endDay),
        queryParams: {
          startDay,
          endDay,
        },
      },
      {
        callback: () => this.reportManagementScriptRepository.reportCompanySource(startDay, endDay),
        queryParams: {
          startDay,
          endDay,
        },
      },
      {
        callback: () => this.reportManagementScriptRepository.reportVip(startDay, endDay),
        queryParams: {
          startDay,
          endDay,
        },
      },
      {
        callback: () => this.reportRevenueSummary(startDay, endDay),
        queryParams: {
          startDay,
          endDay,
        },
      },
    ];

    // eslint-disable-next-line no-restricted-syntax
    for (const report of managementReports) {
      await this.reportMonitor.observeJob(report);
    }
  }

  async generateRevenueReportByPayment(startDay: Date, endDay: Date, date: string): Promise<void> {
    // this.logger.info(`Clearing revenue report for ${date}`);
    // await this.clearRevenueReportByPayment(new Date(date));
    this.logger.info(`Generating revenue report for ${date}`);
    await this.processingRevenueReportByPayment(startDay, endDay, date);
    this.logger.info(`Revenue report generated successfully for ${date}`);
  }

  private async clearRevenueReportByPayment(date: Date) {
    const reports = await this.prismaRead.reportServiceRevenueByPayment.findMany({
      where: {
        platformId: 1,
        date,
      },
    });
    if (reports.length > 0) {
      await this.prismaWrite.reportServiceRevenueEntry.deleteMany({
        where: {
          platformId: 1,
          reportId: {
            in: reports.map((report) => report.id),
          },
        },
      });
      await this.prismaWrite.reportServiceRevenueByPayment.deleteMany({
        where: {
          platformId: 1,
          date,
        },
      });
    }
  }

  private async processingRevenueReportByPayment(startDay: Date, endDay: Date, date: string) {
    const batchSize = 10; // Adjust this value based on your system's capabilities
    let offset = 0;
    let hasMore = true;

    await this.clearRevenueReportByPayment(new Date(date));

    // Fetch payments in batches
    while (hasMore) {
      const reports = await this.prismaRead.kysely
        .selectFrom('orderServicePayments as osp')
        .innerJoin('orderServiceOrders as orders', 'orders.id', 'osp.orderId')
        .innerJoin('orderServiceCategories as pm', 'pm.id', 'osp.paymentMethodId')
        .innerJoin('orderServiceCategories as branch', 'branch.id', 'orders.branchId')
        .select([
          sql<string>`DATE(osp.created_at + INTERVAL '7 hours')`.as('date'),
          'pm.id as paymentMethodId',
          sql<string>`CAST(SUM(osp.amount) AS TEXT)`.as('totalAmount'),
          sql<string>`
            CAST(SUM(CASE
                WHEN orders.order_type::TEXT = 'SO' THEN osp.amount
                WHEN orders.order_type::TEXT = 'SOR' THEN -osp.amount
                ELSE 0
              END
            ) AS TEXT)`.as('totalAmount'),
          'branch.id as branchId',
        ])
        .where('osp.isActive', '=', true)
        .where('osp.createdAt', '>=', startDay)
        .where('osp.createdAt', '<', endDay)
        .groupBy([sql`DATE(osp.created_at + INTERVAL '7 hours')`, 'pm.id', 'branch.id'])
        .orderBy('date')
        .limit(batchSize)
        .offset(offset)
        .execute();

      if (reports.length === 0) {
        hasMore = false;
        break;
      }

      // Convert Promise.all to sequential processing
      // eslint-disable-next-line no-restricted-syntax
      for (const row of reports) {
        const report = await this.prismaWrite.reportServiceRevenueByPayment.upsert({
          where: {
            platformId_date_branchId: {
              platformId: 1,
              date: row.date,
              branchId: row.branchId,
            },
          },
          create: {
            platformId: 1,
            date: row.date,
            branchId: row.branchId,
            finalAmount: 0,
          },
          update: {
            finalAmount: 0,
          },
        });

        await this.prismaWrite.reportServiceRevenueEntry.upsert({
          where: {
            platformId_reportId_paymentMethodId: {
              platformId: 1,
              reportId: report.id,
              paymentMethodId: row.paymentMethodId,
            },
          },
          create: {
            platformId: 1,
            reportId: report.id,
            paymentMethodId: row.paymentMethodId,
            amount: Number(row.totalAmount),
          },
          update: {
            amount: Number(row.totalAmount),
          },
        });
      }

      offset += batchSize;

      if (reports.length < batchSize) {
        hasMore = false;
        break;
      }
    }
  }

  async generateDailyRevenueReportByProduct(startDay: Date, endDay: Date, date: string) {
    // this.logger.info('Clearing revenue report generation');
    // await this.clearReportForDate(date);
    this.logger.info('Starting daily revenue report generation');
    await this.processReportForDate(startDay, endDay, date);
    this.logger.info('Daily revenue report generation completed');
  }

  private async clearReportForDate(date: string) {
    await this.prismaWrite.reportServiceRevenueByProduct.deleteMany({
      where: {
        platformId: 1,
        date: new Date(date),
      },
    });
  }

  private async processReportForDate(from: Date, to: Date, date: string) {
    this.logger.info(`Processing report for date: ${to.toISOString().split('T')[0]}`);

    const batchSize = 200; // Adjust this value based on your system's capabilities
    let offset = 0;
    let hasMore = true;

    // Fetch payments in batches
    const reportData = [];
    while (hasMore) {
      const currentOffset = offset; // capture the current value of offset

      const reports = await this.prismaRead.kysely
        .with('filteredPayments', (db) =>
          db.selectFrom('orderServicePayments as osp')
            .select([
              'osp.orderId as orderId',
              sql`MAX("osp"."created_at")`.as('paymentDate'),
            ])
            .distinct()
            .groupBy('osp.orderId')
            .having(sql`MAX("osp"."created_at")`, '>=', from)
            .having(sql`MAX("osp"."created_at")`, '<', to)) // use the captured value here
        .selectFrom('filteredPayments as payments')
        .innerJoin('orderServiceOrders as o', 'o.id', 'payments.orderId')
        .innerJoin('orderServiceItems as osi', 'osi.orderId', 'o.id')
        .innerJoin('orderServiceCategories as b', 'b.id', 'o.branchId')
        .innerJoin('orderServiceCategories as um', 'um.id', 'osi.uomId')
        .leftJoin('reportServiceCategories as rsc', 'rsc.id', 'o.customerGroupId')
        .select([
          sql<string>`DATE(payments.payment_date + INTERVAL '7 hours')`.as('date'),
          'osi.productId',
          'osi.productName',
          'osi.sku',
          'um.name as uomName',
          'b.name as branchName',
          sql<string>`COALESCE(rsc.name, '')`.as('groupName'),
          sql<number>`COALESCE(osi.vat_rate, 0)`.as('vatRate'),
          'osi.sellingPrice',
          sql<string>`SUM(CASE WHEN CAST(o.order_type AS TEXT) = 'SO' THEN osi.quantity ELSE 0 END)`.as('totalQuantity'),
          sql<string>`SUM(CASE WHEN CAST(o.order_type AS TEXT) = 'SOR' THEN -osi.quantity ELSE 0 END)`.as('returnedQuantity'),
          sql<string>`ROUND(osi.selling_price / (1 + COALESCE(osi.vat_rate, 0)))`.as('preTaxPrice'),
          sql<string>`SUM(CASE WHEN CAST(o.order_type AS TEXT) = 'SO' THEN osi.selling_price * osi.quantity ELSE -osi.refund_amount END)`.as('totalAmount'),
          sql<string>`SUM(CASE 
          WHEN CAST(o.order_type AS TEXT) = 'SO'
            THEN (osi.selling_price - osi.price_after_discount) * osi.quantity
            ELSE 0
          END)`.as('totalDiscount'),
        ])
        .where(sql<string>`CAST(o.status AS TEXT)`, 'in', ['PAID', 'EXPORTED', 'REFUNDED', 'IMPORTED'])
        .where('osi.quantity', '>', 0)
        .groupBy([
          'date',
          'osi.productId',
          'osi.productName',
          'osi.sku',
          'um.name',
          'b.name',
          'rsc.name',
          'osi.vatRate',
          'osi.sellingPrice',
        ])
        .limit(batchSize)
        .offset(currentOffset)
        .execute();

      if (reports.length === 0) {
        hasMore = false;
        break;
      }

      reportData.push(...reports.map((row) => ({
        platformId: 1,
        ...row,
        totalQuantity: Number(row.totalQuantity),
        preTaxPrice: Number(row.preTaxPrice),
        totalAmount: Number(row.totalAmount),
        totalDiscount: Math.round(Number(row.totalDiscount ?? 0)),
        returnedQuantity: Number(row.returnedQuantity),
        vatAmount: Number(row.sellingPrice) - Number(row.preTaxPrice),
        finalAmount: Number(row.totalAmount) - Math.round(Number(row.totalDiscount ?? 0)),
      })));

      offset += batchSize;

      if (reports.length < batchSize) {
        hasMore = false;
        break;
      }
    }

    await this.prismaWrite.$transaction([
      this.prismaWrite.reportServiceRevenueByProduct.deleteMany({
        where: {
          platformId: 1,
          date: new Date(date),
        },
      }),
      this.prismaWrite.reportServiceRevenueByProduct.createMany({
        data: reportData,
        skipDuplicates: true,
      }),
    ]);

    this.logger.info(`Report processing completed for date: ${to.toISOString().split('T')[0]}`);
  }

  async reportKioskVietNewCustomers(startDay: Date, endDay: Date) {
    const hasMore = true;
    let page = 0;
    const limit = 100;
    const platformId = 1;

    while (hasMore) {
      const createdPayments = await this.prismaRead.orderServicePayment.findMany({
        where: {
          createdAt: {
            gte: startDay,
            lt: endDay,
          },
        },
        include: {
          order: true,
        },
        orderBy: [
          { orderId: 'asc' },
          { createdAt: 'desc' },
        ],
        skip: page * limit,
        take: limit,
      });

      if (!(createdPayments.length > 0)) break;
      page += 1;

      const customerIds = createdPayments.map((payment) => payment.order.customerId);

      const orderIds = createdPayments.map((payment) => payment.orderId);

      const customers = await this.prismaRead.customerServiceCustomer.findMany({
        where: {
          platformId,
          id: { in: customerIds },
        },
      });

      const allOrders = await this.prismaRead.orderServiceOrder.findMany({
        where: {
          platformId,
          customerId: { in: customerIds },
          status: { in: [OrderStatus.PAID, OrderStatus.EXPORTED] },
          createdAt: { lte: endDay },
        },
        orderBy: [
          { customerId: 'asc' },
          { createdAt: 'asc' },
        ],
        select: {
          id: true,
          customerId: true,
        },
      });

      const newCustomers = customers.filter((customer) => {
        const firstOrder = allOrders.find((one) => one.customerId === customer.id);
        return orderIds.includes(firstOrder.id);
      });

      await this.prismaService.reportServiceKioskVietNewCustomer.deleteMany({
        where: {
          customerId: { in: newCustomers.map((one) => one.id) },
        },
      });

      const data: Prisma.ReportServiceKioskVietNewCustomerUncheckedCreateInput[] = newCustomers.map((customer) => {
        const payment = createdPayments.find((one) => one.order.customerId === customer.id);
        return {
          platformId,
          customerId: customer?.id ?? 0,
          customerName: customer?.name ?? '',
          customerPhone: customer?.phone ?? '',
          customerAddress: [
            customer?.address,
            customer?.ward,
            customer?.district,
            customer?.province,
          ].filter(Boolean).join(', '),
          customerBirth: customer?.birth,
          customerSex: customer?.sex,
          customerEmail: customer?.email,
          branchId: payment.order.branchId,
          date: payment.createdAt,
        };
      });
      await this.prismaWrite.reportServiceKioskVietNewCustomer.createMany({
        data,
        skipDuplicates: true,
      });
    }
  }

  async reportKioskVietExport(startDay: Date, endDay: Date) {
    const hasMore = true;
    let page = 0;
    const limit = 100;
    const platformId = 1;

    const createdPayments = await this.prismaRead.orderServicePayment.groupBy({
      by: ['orderId'],
      where: {
        createdAt: {
          gte: startDay,
          lte: endDay,
        },
      },
      _max: {
        createdAt: true,
      },
      orderBy: {
        orderId: 'asc',
      },
    });

    const createdOrderIds = [...new Set(createdPayments.map((one) => one.orderId))];

    const reportData = [];

    while (hasMore) {
      const ordersOfThisDay = await this.prismaRead.orderServiceOrder.findMany({
        where: {
          id: { in: createdOrderIds },
          orderType: OrderType.SO,
        },
        include: {
          orderServiceItems: {
            include: {
              barcode: true,
            },
          },
        },
        orderBy: { id: 'asc' },
        skip: page * limit,
        take: limit,
      });

      if (!(ordersOfThisDay.length > 0)) break;
      page += 1;

      const customerIds = ordersOfThisDay.map((order) => order.customerId);

      const customers = await this.prismaRead.customerServiceCustomer.findMany({
        where: {
          platformId,
          id: { in: customerIds },
        },
      });

      const branches = await this.prismaRead.cateServiceCategory.findMany({
        where: {
          platformId,
          categoryType: CategoryType.branch,
        },
      });

      const productIds = ordersOfThisDay.flatMap((order) => order.orderServiceItems.map((item) => item.productId));

      const products = await this.prismaRead.productServiceProduct.findMany({
        where: {
          platformId,
          id: { in: productIds },
          ...allRecordsCondition,
        },
      });

      const barcodeIds = ordersOfThisDay.flatMap((order) => order.orderServiceItems.flatMap((item) => item.barcode.map((one) => one.barcodeId)));

      const barcodes = await this.prismaRead.warehouseServiceBarcode.findMany({
        where: {
          platformId,
          id: { in: barcodeIds },
          ...allRecordsCondition,
        },
      });

      const data: Prisma.ReportServiceKioskVietExportUncheckedCreateInput[] = ordersOfThisDay.flatMap((order) => {
        const branchCode = (branches.find((branch) => branch.id === order.branchId)?.metadata as { code: string }).code;
        const customer = customers.find((one) => one.id === order.customerId);

        const orderPaidAt = createdPayments.find((one) => one.orderId === order.id)?._max?.createdAt;

        const customerAddress = [
          customer?.address,
          customer?.ward,
          customer?.district,
          customer?.province,
        ].filter(Boolean).join(', ');

        const totalAmount = order.orderServiceItems.filter((item) => {
          const product = products.find((one) => one.id === item.productId);
          return product.referenceCode;
          // eslint-disable-next-line no-mixed-operators
        }).reduce((acc, cur) => acc + cur.priceAfterDiscount * cur.quantity, 0);

        return order.orderServiceItems.flatMap((item) => {
          const product = products.find((one) => one.id === item.productId);
          if (item.barcode.length) {
            return item.barcode.map((itemBarcode) => {
              const barcode = barcodes.find((one) => one.id === itemBarcode.barcodeId);
              return {
                platformId,
                orderId: order.id,
                orderCode: order.code,
                orderPaidAt,
                branchId: order.branchId,
                seller: branchCode,
                customerId: customer.id,
                customerName: customer.name,
                customerPhone: customer.phone,
                customerAddress,
                customerEmail: customer.email,
                productCode: product?.referenceCode,
                quantity: itemBarcode.quantity,
                lotNumber: barcode?.lotNumber,
                expDate: barcode?.expDate,
                price: item.sellingPrice,
                cash: totalAmount,
              };
            });
          }

          return [
            {
              platformId,
              orderId: order.id,
              orderCode: order.code,
              orderPaidAt,
              branchId: order.branchId,
              seller: branchCode,
              customerId: customer?.id,
              customerName: customer?.name,
              customerPhone: customer?.phone,
              customerAddress,
              productCode: product?.referenceCode,
              quantity: item.quantity,
              price: item.sellingPrice,
              cash: totalAmount,
            },
          ];
        });
      });

      const filteredData = data.filter((one) => one.productCode && one.quantity > 0);
      reportData.push(...filteredData);
    }

    await this.prismaWrite.$transaction([
      this.prismaWrite.reportServiceKioskVietExport.deleteMany({
        where: {
          orderId: { in: createdOrderIds },
        },
      }),
      this.prismaWrite.reportServiceKioskVietExport.createMany({
        data: reportData,
        skipDuplicates: true,
      }),
    ]);
  }

  async reportKioskVietStock() {
    const hasMore = true;
    let page = 0;
    const limit = 10;
    const platformId = 1;

    const warehouses = await this.prismaRead.cateServiceCategory.findMany({
      where: {
        platformId,
        categoryType: CategoryType.warehouse,
      },
      select: { id: true },
    });

    const warehouseIds = warehouses.map((one) => one.id);

    while (hasMore) {
      const products = await this.prismaRead.productServiceProduct.findMany({
        where: {
          platformId,
          referenceCode: {
            not: {
              equals: '',
            },
          },
        },
        orderBy: { id: 'asc' },
        skip: page * limit,
        take: limit,
      });

      if (!(products.length > 0)) break;

      page += 1;

      const productIds = products.map((product) => product.id);

      const barcodes = await this.prismaRead.warehouseServiceBarcode.findMany({
        where: {
          platformId,
          productId: { in: productIds },
        },
        include: { barcodeStock: true },
      });

      const data: Prisma.ReportServiceKioskVietStockCreateInput[] = products.map((product) => {
        const lotData: Record<string, any>[] = [];

        barcodes.filter((one) => one.productId === product.id).forEach((barcode) => {
          let index = lotData.findIndex((one) => one.lotNumber === barcode.lotNumber);

          if (index === -1) { lotData.push({ lotNumber: barcode.lotNumber }); } index = lotData.length - 1;

          barcode.barcodeStock.forEach((stock) => {
            lotData[index][stock.warehouseId] = (lotData[index][stock.warehouseId] ?? 0) + stock.quantity;
          });
        });

        return {
          platformId: 1,
          productId: product.id,
          name: product.name,
          code: product.referenceCode,
          stocks: lotData,
          totalAmount: {
            ...(
              warehouseIds.reduce((acc, currId) => ({
                ...acc, [currId]: lotData.reduce((acc2, curr) => acc2 + (curr[currId] ?? 0), 0),
              }), {})
            ),
          },
        };
      });

      const promises = data.map(async (one) => this.prismaWrite.reportServiceKioskVietStock.upsert({
        where: {
          productId: one.productId,
        },
        create: one,
        update: one,
      }));

      await Promise.all(promises);
    }
  }

  async reportMisa(startDay: Date, endDay: Date) {
    const hasMore = true;
    let page = 0;
    const limit = 1000;
    const platformId = 1;

    const loyaltyMethod = await this.prismaRead.cateServiceCategory.findFirst({
      where: {
        platformId,
        name: PAYMENT_METHODS.LOYALTY_POINT,
      },
    });

    const loyaltyMethodId = loyaltyMethod.id;

    const cashMethod = await this.prismaRead.cateServiceCategory.findFirst({
      where: {
        platformId,
        name: PAYMENT_METHODS.CASH,
      },
    });

    const cashMethodId = cashMethod.id;

    const createdPayments = await this.prismaRead.orderServicePayment.groupBy({
      by: ['orderId'],
      where: {
        createdAt: {
          gte: startDay,
          lte: endDay,
        },
      },
      _max: {
        createdAt: true,
      },
      orderBy: {
        orderId: 'asc',
      },
    });

    const createdOrderIds = createdPayments.map((one) => one.orderId);
    if (createdOrderIds.length === 0) {
      this.logger.info('No orders found for Misa report');
      return;
    }

    const totalReportData: Prisma.ReportServiceMisaUncheckedCreateInput[] = [];

    while (hasMore) {
      const ordersOfThisDay = await this.prismaRead.orderServiceOrder.findMany({
        where: {
          // code: 'SOR241028171358565',
          id: { in: createdOrderIds },
        },
        include: {
          orderServiceItems: {
            include: {
              barcode: true,
              unitMeasurement: {
                select: {
                  name: true,
                },
              },
            },
          },
          orderServicePayments: {
            orderBy: {
              updatedAt: 'desc',
            },
          },
          orderServicePromotions: {
            where: {
              isActive: true,
              promotionType: {
                in: [
                  PromotionType.ORDER, PromotionType.AMBASSADOR, PromotionType.CONVERTED_FROM_LOYALTY_POINTS,
                ],
              },
            },
          }
        },
        orderBy: { id: 'asc' },
        skip: page * limit,
        take: limit,
      });

      if (ordersOfThisDay.length === 0) break;
      page += 1;

      const customerIds = ordersOfThisDay.map((order) => order.customerId);

      const customers = await this.prismaRead.customerServiceCustomer.findMany({
        where: {
          platformId,
          id: { in: customerIds },
        },
      });

      const warehouses = await this.prismaRead.cateServiceCategory.findMany({
        where: {
          platformId,
          categoryType: CategoryType.warehouse,
        },
      });

      const productIds = ordersOfThisDay.flatMap((order) => order.orderServiceItems.map((item) => item.productId));

      const products = await this.prismaRead.productServiceProduct.findMany({
        where: {
          platformId,
          id: { in: productIds },
          ...allRecordsCondition,
        },
      });

      const barcodeIds = ordersOfThisDay.flatMap((order) => order.orderServiceItems.flatMap((item) => item.barcode.map((one) => one.barcodeId)));

      const barcodes = await this.prismaRead.warehouseServiceBarcode.findMany({
        where: {
          platformId,
          id: { in: barcodeIds },
        },
      });

      ordersOfThisDay.forEach((order) => {
        const warehouseCode = (warehouses.find((one) => one.id === order.warehouseId)?.metadata as { code: string }).code;
        const customer = customers.find((one) => one.id === order.customerId);

        if (!customer) {
          return;
        }

        const doesOrderContainService = order.orderServiceItems.some((item) => item.productGroup === ProductGroup.SERVICE
          && item.priceAfterDiscount * item.quantity > 0);

        const loyaltyPayment = order.orderServicePayments.filter((one) => one.paymentMethodId === loyaltyMethodId).reduce((acc, curr) => acc + Number(curr.amount), 0);

        // eslint-disable-next-line max-len
        const customerAddress = `${customer?.address ? `${customer?.address}, ` : ''}${customer?.ward ? `${customer?.ward}, ` : ''}${customer?.district ? `${customer?.district}, ` : ''}${customer?.province ?? ''}`;

        const orderPaidAt = order.orderServicePayments[0].createdAt;

        const data = {
          platformId,
          orderId: order.id,
          orderCode: order.code,
          referenceCode: order.referenceCode,
          orderPaidAt,
          branchId: order.branchId,
          warehouseCode,
          customerId: customer.id,
          customerName: customer.name,
          customerPhone: customer.phone,
          customerAddress,
          productNames: [],
          productCodes: [],
          productGroups: [],
          unitMeasurements: [],
          lotNumbers: [],
          expDates: [],
          vatRates: [],
          quantities: [],
          prices: [],
          amounts: [],
          vatAmounts: [],
          paidByCashOrLoyalty: order.orderServicePayments.every((one) => one.paymentMethodId === cashMethodId || one.paymentMethodId === loyaltyMethodId),
          payments: order.orderServicePayments.reduce((acc, curr) => ({
            ...acc, [`P${curr.paymentMethodId}`]: curr.amount,
          }), {}),
        };

        order.orderServiceItems.forEach((item) => {
          const product = products.find((one) => one.id === item.productId);

          const itemQuantity = order.orderType === OrderType.SO ? item.quantity : item.quantity * (-1);

          const price = Math.round(item.priceAfterDiscount / (1 + item.vatRate));

          if (item.barcode.length) {
            item.barcode.forEach((itemBarcode) => {
              const barcode = barcodes.find((one) => one.id === itemBarcode.barcodeId);

              const barcodeQuantity = order.orderType === OrderType.SO ? itemBarcode.quantity : itemBarcode.quantity * (-1);

              const amount = order.orderType === OrderType.SO ? Math.round((barcodeQuantity * item.priceAfterDiscount) / (1 + item.vatRate))
                : Math.round(barcodeQuantity * (item.refundAmount / item.quantity));

              const vatAmount = order.orderType === OrderType.SOR ? 0 : (Math.round(barcodeQuantity * item.priceAfterDiscount) - amount);

              if (barcodeQuantity !== 0) {
                data.productNames.push(product?.name || '');
                data.productCodes.push(product?.sku || '');
                data.productGroups.push(product?.group ? PRODUCT_GROUPS[product.group] : '');
                data.unitMeasurements.push(item.unitMeasurement?.name || '');
                data.vatRates.push(item.vatRate?.toString() || '');
                data.quantities.push(barcodeQuantity.toString());
                data.lotNumbers.push(barcode?.lotNumber);
                data.expDates.push(barcode?.expDate?.toISOString());
                data.prices.push(price.toString());
                data.amounts.push(amount.toString());
                data.vatAmounts.push(vatAmount.toString());
              }
            });
          } else if (itemQuantity !== 0) {
            const amount = order.orderType === OrderType.SO ? Math.round((itemQuantity * item.priceAfterDiscount) / (1 + item.vatRate))
              : (-1) * item.refundAmount;

            // If order type is SOR, vatAmount is 0
            const vatAmount = order.orderType === OrderType.SOR ? 0 :
              (Math.round(itemQuantity * item.priceAfterDiscount) - Math.round((itemQuantity * item.priceAfterDiscount) / (1 + item.vatRate)));

            data.productNames.push(product?.name || '');
            data.productCodes.push(product?.sku || '');
            data.productGroups.push(product?.group ? PRODUCT_GROUPS[product.group] : '');
            data.unitMeasurements.push(item.unitMeasurement?.name || '');
            data.vatRates.push(item.vatRate?.toString() || '');
            data.quantities.push(itemQuantity.toString());
            data.lotNumbers.push('');
            data.expDates.push('');
            data.prices.push(price.toString());
            data.amounts.push(amount.toString());
            data.vatAmounts.push(vatAmount.toString());
          }
        });

        if (loyaltyPayment > 0) {
          data.productNames.push(doesOrderContainService ? 'KM0' : 'KM');
          data.productCodes.push('');
          data.productGroups.push('');
          data.unitMeasurements.push('');
          data.vatRates.push('');
          data.quantities.push('');
          data.lotNumbers.push('');
          data.expDates.push('');
          data.prices.push('');
          data.amounts.push((order.orderType === OrderType.SOR ? loyaltyPayment : loyaltyPayment * (-1)).toString());
          data.vatAmounts.push('');
        }

        // Add separate lines for each promotion type
        const promotionTypes = [PromotionType.ORDER, PromotionType.AMBASSADOR, PromotionType.CONVERTED_FROM_LOYALTY_POINTS];

        promotionTypes.forEach((promotionType) => {
          const promotionsOfType = order.orderServicePromotions.filter(promotion => promotion.promotionType === promotionType);
          const totalDiscount = promotionsOfType.reduce((total, promotion) => total + (promotion.amount || 0), 0);

          if (totalDiscount > 0) {
            const promotionName = PROMOTION_TYPE_NAMES[promotionType];
            data.productNames.push(promotionName);
            data.productCodes.push('');
            data.productGroups.push('');
            data.unitMeasurements.push('');
            data.vatRates.push('');
            data.quantities.push('');
            data.lotNumbers.push('');
            data.expDates.push('');
            data.prices.push('');
            data.amounts.push((order.orderType === OrderType.SOR ? totalDiscount : totalDiscount * (-1)).toString());
            data.vatAmounts.push('');
          }
        });
        totalReportData.push(data);
      });
    }
    await this.prismaWrite.$transaction([
      this.prismaWrite.reportServiceMisa.updateMany({
        where: {
          orderId: { in: createdOrderIds },
        },
        data: {
          isActive: false,
        },
      }),
      this.prismaWrite.reportServiceMisa.createMany({
        data: totalReportData,
        skipDuplicates: true,
      }),
    ]);
  }

  // Thống kê số khách hàng theo nhân viên phụ trách
  async reportCustomerByStaffAssignments(startDay: Date, endDay: Date) {
    await this.prismaService.reportServiceCustomerByStaffAssignments.deleteMany({
      where: {
        createdAt: {
          gte: startDay,
          lt: endDay,
        },
      },
    });

    const result = await this.reportsRepository.reportCustomerByStaffAssignments({
      platformId: 1,
      start: startDay,
      end: endDay,
    });

    await this.prismaService.reportServiceCustomerByStaffAssignments.createMany({
      data: result,
      skipDuplicates: true,
    });
  }

  // Thống kê số khách theo nhân viên phục vụ
  async reportServedStaff(startDay: Date, endDay: Date) {
    await this.prismaService.reportServiceServedStaff.deleteMany({
      where: {
        createdAt: {
          gte: startDay,
          lt: endDay,
        },
      },
    });

    const result = await this.reportsRepository.reportServedStaffUsingPrismaByDay({
      platformId: 1,
      start: startDay,
      end: endDay,
    });

    await this.prismaService.reportServiceServedStaff.createMany({
      data: result,
      skipDuplicates: true,
    });
  }

  // Danh sách khách hàng sử dụng dịch vụ VIP
  async reportUsageVipService(startDay: Date, endDay: Date) {
    const hasMore = true;
    let page = 0;
    const limit = 1000;
    const platformId = 1;

    await this.prismaService.reportServiceUsedVIPService.deleteMany({
      where: {
        paymentDate: {
          gte: startDay,
          lt: endDay,
        },
      },
    });

    while (hasMore) {
      const result = await this.reportsRepository.reportUsedVIPServiceCustomersUsingPrisma({
        platformId,
        start: startDay,
        end: endDay,
        limit,
        offset: page * limit,
      });
      if (!(result.length > 0)) break;
      page += 1;

      await this.prismaService.reportServiceUsedVIPService.createMany({
        data: result,
        skipDuplicates: true,
      });
    }
  }

  async reportRevenueByOrder(startDay: Date, endDay: Date) {
    let hasMore = true;
    let page = 0;
    const limit = 1000;

    const reportData = [];
    while (hasMore) {
      const orders = await this.reportsRepository.findOrder(
        this.platformId,
        page,
        limit,
        startDay,
        endDay,
      );

      page += 1;

      if (orders.length < limit) { hasMore = false; }

      const visitCount = await this.prismaRead.clinicServiceVisit.groupBy({
        by: ['customerId'],
        _count: {
          id: true,
        },
        where: {
          customerId: {
            in: orders.map((order) => order.customerId),
          },
          isActive: true,
          createdAt: {
            lte: endDay,
          },
        },
      });

      const visitIds = Array.from(new Set(orders.map((order) => order.visitId).filter((id) => id !== null)));

      let visitIdIndexMap = new Map<number, number>();

      if (visitIds.length > 0) {
        const visits = await this.prismaRead.clinicServiceVisit.findMany({
          where: {
            id: { in: visitIds },
          },
          select: {
            id: true,
            customerId: true,
            index: true,
          },
        });
        visitIdIndexMap = new Map(visits.map((visit) => [visit.id, visit.index]));
      }

      const titles = await this.prismaRead.authServiceUsersOnCategories.findMany({
        where: {
          userId: {
            in: orders.map((order) => order.creatorId),
          },
          category: {
            categoryType: CategoryType.title,
          },
        },
        include: {
          category: true,
        },
      });

      const customers = await this.prismaRead.customerServiceCustomer.findMany({
        where: {
          id: {
            in: orders.map((order) => order.customerId),
          },
        },
      });

      const barcodes = await this.prismaRead.warehouseServiceBarcode.findMany({
        where: {
          id: {
            in: orders.flatMap((order) => order.orderServiceItems.flatMap((item) => item.barcode.map((one) => one.barcodeId))),
          },
        },
      });

      const productIds = orders.flatMap((order) => order.orderServiceItems.map((item) => item.productId));

      const products = await this.prismaRead.productServiceProduct.findMany({ where: { id: { in: productIds } } });

      const productGroupsMap = new Map(products.map((product) => [product.id, PRODUCT_GROUPS[product.group]]));

      const listPrescriptionCodesFromSellingOrder = orders.filter((order) => order.orderType === OrderType.SO).map((order) => order.referenceCode);

      const listSellingOrderCodeFromReturnOrder = orders.filter((order) => order.orderType === OrderType.SOR).map((order) => order.referenceCode);

      const listSellingOrdersFromReturnOrder = listSellingOrderCodeFromReturnOrder.length > 0 ? await this.prismaRead.orderServiceOrder.findMany({
        where: {
          code: { in: listSellingOrderCodeFromReturnOrder },
        },
        select: {
          code: true,
          createdAt: true,
          referenceCode: true,
        },
      }) : [];

      const listPrescriptionCodesFromReturnOrder = listSellingOrdersFromReturnOrder.map((one) => one.referenceCode);

      const listPrescriptionCodes = [...listPrescriptionCodesFromSellingOrder ?? [], ...listPrescriptionCodesFromReturnOrder ?? []].filter((item) => item !== null);

      const prescriptions = listPrescriptionCodes.length > 0 ? await this.prismaRead.clinicServicePrescription.findMany({
        where: {
          code: { in: listPrescriptionCodes },
        },
        select: {
          code: true,
          createdByName: true,
        },
      }) : [];

      const data: Prisma.ReportServiceRevenueByOrderUncheckedCreateInput[] = orders.map((order) => {
        const customer = customers.find((one) => one.id === order.customerId);

        const paymentDate = order.orderServicePayments?.[0].createdAt;

        const { referenceCode } = order;

        let doctor;
        let sellingOrderCode;
        let sellingOrderDate;

        if (referenceCode) {
          if (order.orderType === OrderType.SO) {
            doctor = prescriptions.find((one) => one.code === referenceCode)?.createdByName;
          } else {
            // Case selling order return
            const sellingOrder = listSellingOrdersFromReturnOrder.find((one) => one.code === referenceCode);

            if (sellingOrder) {
              doctor = prescriptions.find((one) => one.code === sellingOrder.referenceCode)?.createdByName;
              sellingOrderCode = sellingOrder.code;
              sellingOrderDate = sellingOrder.createdAt;
            }
          }
        }

        const loyaltyPayment = order.orderServicePayments.find((one) => one.paymentMethod.name === PAYMENT_METHODS.LOYALTY_POINT);

        const loyaltyAmount = loyaltyPayment?.amount ?? 0;

        return {
          platformId: 1,
          code: order.code,
          orderType: order.orderType,
          date: paymentDate,
          customerId: order.customerId,
          customerName: order.customerName,
          customerPhone: order.customerPhone,
          // eslint-disable-next-line max-len
          customerAddress: [
            customer?.address,
            customer?.ward,
            customer?.district,
            customer?.province,
          ].filter(Boolean).join(', '),
          customerCheckupCount: visitCount.find((one) => one.customerId === order.customerId)?._count?.id ?? 1,
          index: order?.visitId ? visitIdIndexMap.get(order.visitId) : 0,

          status: order.status,
          cashierName: order.cashierName ?? '',
          doctorName: doctor ?? '',

          branchId: order.branch?.id,
          branchName: order.branch?.name,
          warehouseName: order.warehouse?.name,

          productName: order.orderServiceItems.map((item) =>
            item.productName),

          productTypeName: order.orderServiceItems.map((item) =>
            item.productTypeName),

          productGroup: order.orderServiceItems.map((item) => productGroupsMap.get(item.productId) ?? ''),

          sku: order.orderServiceItems.map((item) =>
            item.sku),
          referenceCode: sellingOrderCode,
          orderCreatedAt: sellingOrderDate,
          unitMeasurement: order.orderServiceItems.map((item) =>
            item.unitMeasurement?.name),

          quantity: order.orderServiceItems.map((item) =>
            item.quantity),
          barcode: order.orderServiceItems.map((item) =>
            item.barcode.map((itemBarcode) => barcodes.find((one) => one.id === itemBarcode.barcodeId)?.barcode)?.join(', ')),
          lotNumber: order.orderServiceItems.map((item) =>
            item.barcode.map((itemBarcode) => barcodes.find((one) => one.id === itemBarcode.barcodeId)?.lotNumber)?.join(', ')),
          expDate: order.orderServiceItems.map((item) =>
            item.barcode.map((itemBarcode) => {
              const expDate = barcodes.find((one) => one.id === itemBarcode.barcodeId)?.expDate;
              return expDate ? moment.tz(expDate, this.timezone).format('DD/MM/YYYY') : null;
            })?.join(', ')),
          sellingPrice: order.orderServiceItems.map((item) =>
            item.sellingPrice),
          totalDiscount: order.orderServiceItems.map((item) =>
            Math.round((item.discountRate * item.sellingPrice) / 100) + item.discountAmount),
          totalDiscountVoucher: order.orderServiceItems.map((item) =>
            Math.round(item.voucherAmount ?? 0)),
          finalSellingPrice: order.orderServiceItems.map((item) =>
            Math.round(item.priceAfterDiscount ?? 0)),
          itemTotalPrice: order.orderType === OrderType.SO ? order.orderServiceItems.map((item) =>
            Math.round(((item.priceAfterDiscount ?? 0) * item.quantity)))
            : order.orderServiceItems.map((item) => item.refundAmount ?? 0),
          totalAmount: order.totalAmount,
          actualReceivedAmount: order.totalAmount - BigInt(loyaltyAmount),
          creatorName: order.creatorName,

          creatorTitles: titles.filter((one) => one.userId === order.creatorId)?.map((title) => title.category?.name)?.join(', '),

          payments: order.orderServicePayments?.reduce((acc, cur) => ({ ...acc, [`P${cur.paymentMethodId}`]: Number(cur.amount) ?? 0 }), {}),
        };
      });

      reportData.push(...data);
    }

    await this.prismaWrite.$transaction([
      this.prismaWrite.reportServiceRevenueByOrder.deleteMany({
        where: {
          date: {
            gte: startDay,
            lte: endDay,
          },
        },
      }),
      this.prismaWrite.reportServiceRevenueByOrder.createMany({
        data: reportData,
        skipDuplicates: true,
      }),
    ]);

    this.logger.info('Report Revenue by order successfully!');
  }

  async reportOutpatient(startDay: Date, endDay: Date) {
    let hasMore = true;
    let page = 0;
    const limit = 1000;

    const reportData: Prisma.ReportServiceOutpatientUncheckedCreateInput[] = [];

    while (hasMore) {
      const visits = await this.prismaService.clinicServiceVisit.findMany({
        where: {
          createdAt: {
            gte: startDay,
            lte: endDay,
          },
        },
        include: {
          ClinicServicePrescription: {
            include: {
              branch: true,
            },
          },
          visitMovements: {
            include: {
              queue: {
                include: {
                  branch: true,
                },
              },
            },
          },
        },
        orderBy: {
          id: 'desc',
        },
        skip: page * limit,
        take: limit,
      });

      page += 1;

      if (visits.length < limit) { hasMore = false; }

      const customerIds = visits.map((visit) => visit.customerId);

      const customers = await this.prismaRead.customerServiceCustomer.findMany({
        where: {
          id: { in: customerIds },
        },
        include: {
          staffAssignments: {
            include: {
              title: {
                where: {
                  name: {
                    in: ['Dược sĩ tư vấn', 'Trưởng dược sĩ tư vấn'],
                  },
                },
              },
            },
          },
        },
      });

      const firstVisits = await this.prismaRead.clinicServiceVisit.groupBy({
        by: ['customerId'],
        where: {
          customerId: {
            in: customerIds,
          },
          staffId: {
            not: null,
          },
        },
        _min: {
          id: true,
        },
      });

      const firstVisitIds = firstVisits.map((one) => one._min.id);

      const filteredVisits = visits.filter((visit) => firstVisitIds.includes(visit.id));

      const fieldResponses = await this.prismaRead.formServiceFieldResponse.findMany({
        where: {
          response: {
            referenceCode: {
              in: filteredVisits.map((visit) => visit.id.toString()),
            },
            userType: UserType.STAFF,
          },
          field: {
            OR: [
              { label: { equals: 'Tình trạng mụn' } },
              { label: { equals: 'Chẩn đoán' } },
              { label: { equals: 'Triệu chứng chính' } },
            ],
          },
        },
        select: {
          fieldId: true,
          field: {
            select: {
              label: true,
            },
          },
          response: {
            select: {
              referenceCode: true,
              createdByName: true,
            },
          },
          metadata: true,
        },
      });

      const data: Prisma.ReportServiceOutpatientUncheckedCreateInput[] = filteredVisits.map((visit) => {
        const acneField = fieldResponses.find((one) => one.response.referenceCode === visit.id.toString()
          && one.field.label.toLowerCase().includes('tình trạng mụn'));
        const acneValue = (acneField?.metadata as { value: string[] })?.value?.join(', ')?.replace(/\|/g, ' ');

        const diagnosisField = fieldResponses.find((one) => one.response.referenceCode === visit.id.toString()
          && one.field.label.toLowerCase().includes('chẩn đoán'));

        const rawValue = (diagnosisField?.metadata as { value?: string | string[] })?.value;

        const diagnosisValue = Array.isArray(rawValue)
          ? rawValue.join('. ').replace(/\|/g, ' ')
          : (rawValue ?? '').replace(/\|/g, ' ');

        const mainSymptomField = fieldResponses.find((one) => one.response.referenceCode === visit.id.toString()
          && one.field.label.toLowerCase().includes('triệu chứng chính'));
        const mainSymptomValue = (mainSymptomField?.metadata as { value: string[] })?.value?.join('. ')
          .replace(/\|/g, ' ');

        const reasonValue =
          acneValue ||
          `${diagnosisValue ? `${diagnosisValue}. ` : ''}${mainSymptomValue ?? ''}`.replace(/\|/g, ' ');

        const customer = customers.find((one) => one.id === visit.customerId);

        return {
          platformId: 1,
          branchId: visit.ClinicServicePrescription[0].branchId ?? visit.visitMovements[0].queue.branchId,
          branchName: visit.ClinicServicePrescription[0].branch.name ?? visit.visitMovements[0].queue.branch.name,
          customerName: customer.name,
          customerCode: customer.id.toString(),
          reason: reasonValue,
          diagnosis: diagnosisValue,
          doctorName: visit?.staffName || visit.ClinicServicePrescription[0].createdByName ||
            fieldResponses.find((one) => one.response.referenceCode === visit.id.toString()
              && one.field.label.toLowerCase().includes('chẩn đoán'))?.response.createdByName,
          date: visit.createdAt,
          staff: customer.staffAssignments.map((one) => one.staffName).join(', '),
        };
      }).filter((one) => one.doctorName);

      reportData.push(...data);
    }

    await this.prismaWrite.$transaction([
      this.prismaWrite.reportServiceOutpatient.deleteMany({
        where: {
          date: { gte: startDay, lte: endDay },
        },
      }),
      this.prismaWrite.reportServiceOutpatient.createMany({
        data: reportData,
        skipDuplicates: true,
      }),
    ]);

    this.logger.info('Report outpatient successfully!');
  }

  async reportMedicalExaminationBook(startDay: Date, endDay: Date) {
    const LOGIC_SWITCH_DATE = moment.tz(NEW_MEDICAL_EXAMINATION_BOOK_LOGIC_EFFECTIVE_DATE, TIMEZONE_VN).toDate();

    try {
      // If the report period is entirely before the switch date, use old logic
      if (endDay < LOGIC_SWITCH_DATE) {
        await this.reportMedicalExaminationBookV1(startDay, endDay);
        return;
      }

      // If the report period is entirely after the switch date, use new logic
      if (startDay >= LOGIC_SWITCH_DATE) {
        await this.reportMedicalExaminationBookV2(startDay, endDay);
        return;
      }

      // If the report period spans across the switch date, split it
      const beforeSwitchEnd = new Date(LOGIC_SWITCH_DATE.getTime() - 24 * 60 * 60 * 1000); // Day before switch

      // Run old logic for period before switch date
      await this.reportMedicalExaminationBookV1(startDay, beforeSwitchEnd);

      // Run new logic for period from switch date onwards
      await this.reportMedicalExaminationBookV2(LOGIC_SWITCH_DATE, endDay);

      this.logger.info('Report medical examination book completed for both periods!');
    } catch (error) {
      this.logger.error('Error generating medical examination book report:', error);
      throw error;
    }
  }

  async reportMedicalExaminationBookV1(startDay: Date, endDay: Date) {
    let hasMore = true;
    let page = 0;
    const limit = 1000;

    const reportData = [];
    while (hasMore) {
      const createdPayments = await this.prismaRead.orderServicePayment.findMany({
        where: {
          createdAt: {
            gte: startDay,
            lte: endDay,
          },
          order: {
            orderType: 'SO',
            referenceCode: { not: null },
          },
        },
        select: {
          createdAt: true,
          order: {
            select: {
              referenceCode: true,
            },
          },
        },
        orderBy: {
          id: 'asc',
        },
        skip: page * limit,
        take: limit,
      });

      page += 1;

      if (createdPayments.length < limit) hasMore = false;

      const payments = createdPayments.reverse();

      const prescriptions = await this.prismaRead.clinicServicePrescription.findMany({
        where: {
          code:
            { in: payments.map((payment) => payment.order.referenceCode) },
        },
        include: {
          items: {
            where: {
              isActive: true,
            },
          },
          branch: {
            select: {
              name: true,
            },
          },
          visit: {
            select: {
              staffId: true,
              customerId: true,
            },
          },
        },
      });

      const visitIds = prescriptions.map((prescription) => prescription.visitId);

      const visits = await this.prismaRead.clinicServiceVisit.findMany({
        where: {
          id: { in: visitIds },
        },
      });

      // 2. Get customer information
      const customerIds = prescriptions.map((prescription) => prescription.visit.customerId);

      const customers = await this.prismaRead.customerServiceCustomer.findMany({
        where: {
          id: {
            in: customerIds,
          },
        },
        select: {
          id: true,
          name: true,
          healthId: true,
          ethnicity: true,
          occupation: true,
          province: true,
          district: true,
          ward: true,
          address: true,
          sex: true,
          birth: true,
          identificationNumber: true,
        },
      });

      // 3. Get examination results
      const fieldResponses = await this.prismaRead.formServiceFieldResponse.findMany({
        where: {
          response: {
            referenceCode: {
              in: visitIds.map((id) => id.toString()),
            },
            userType: UserType.STAFF,
            form: {
              type: FormType.MEDICAL_RECORD,
            },
          },
          field: {
            OR: [
              { label: { contains: 'triệu chứng', mode: 'insensitive' } },
              { label: { contains: 'chẩn đoán', mode: 'insensitive' } },
            ],
          },
          metadata: { not: null },
        },
        select: {
          fieldId: true,
          field: {
            select: {
              label: true,
            },
          },
          response: {
            select: {
              referenceCode: true,
              createdByName: true,
            },
          },
          metadata: true,
        },
      });

      // 4. Get prescription items

      const productIds = [...new Set(prescriptions.flatMap((prescription) => prescription.items.map((item) => item.productId)))];

      const products = await this.prismaRead.productServiceProduct.findMany({
        where: {
          id: { in: productIds },
          ...allRecordsCondition,
        },
        include: {
          productType: true,
        },
      });

      const creators = await this.prismaRead.authServiceUser.findMany({
        where: {
          id: { in: visits.filter((one) => one.staffId).map((one) => one.staffId) },
        },
        select: {
          id: true,
          name: true,
          legalName: true,
        },
      });

      const data = prescriptions.map((prescription, index) => {
        const customer = customers.find((c) => c.id === prescription.visit.customerId);

        const creator = creators.find((one) => one.id === prescription.visit.staffId);

        const addressArray = [customer.address, customer.ward, customer.district, customer.province];
        const address = addressArray.filter((item) => item !== null && item !== undefined && item !== '').join(', ');
        const checkupResults = fieldResponses
          .filter((cr) => cr.response.referenceCode === prescription.visitId.toString())
          .map((cr) => ({
            fieldId: cr.fieldId,
            fieldLabel: cr.field.label,
            createdByName: cr.response.createdByName,
            responseMetadata: cr.metadata,
          }));

        const prescriptionItems = prescription.items
          .map((item) => {
            const product = products.find((p) => p.id === item.productId);
            if (!product) {
              this.logger.info(`Product not found for id: ${item.productId}`);
            }
            return {
              ...item, group: product?.group, type: product?.productType.name, technicalName: product?.technicalName,
            };
          })
          .filter((pi) => (pi.group === ProductGroup.MEDICINE || pi.group === ProductGroup.SERVICE)
            && pi.type !== 'Phi vật lý' && !pi.isAdditionalItemFromOrder);

        const uniqueServiceProducts = prescriptionItems?.filter((item, itemIndex, self) => {
          if (item.group !== ProductGroup.SERVICE) return true;

          if (!item.technicalName) return true;

          return (
            itemIndex === self.findIndex((t) => t.technicalName === item.technicalName)
          );
        });

        const sortedProducts = uniqueServiceProducts?.sort((a, b) => {
          // Sort by product group first - medicines before services
          if (
            a.group === ProductGroup.SERVICE &&
            b.group !== ProductGroup.SERVICE
          ) return 1;

          if (a.group !== ProductGroup.SERVICE && b.group === ProductGroup.SERVICE) return -1;

          // For medicines, sort viên first
          if (
            a.group === ProductGroup.MEDICINE &&
            b.group === ProductGroup.MEDICINE
          ) {
            if (a.uomName === 'Viên' && b.uomName !== 'Viên') return -1;
            if (a.uomName !== 'Viên' && b.uomName === 'Viên') return 1;
          }

          // Then sort by technical name
          return (a.productName ?? '').localeCompare(b.productName ?? '');
        });

        const symptom = checkupResults
          .filter((item: any) =>
            item.fieldLabel.toLowerCase().includes('triệu chứng') && item.responseMetadata?.value)
          .map((item: any) => item.responseMetadata?.value)?.[0];

        const diagnosis = checkupResults
          .filter((item: any) =>
            item.fieldLabel.toLowerCase().includes('chẩn đoán') && item.responseMetadata?.value)
          .map((item: any) => item.responseMetadata?.value)?.[0];

        const payment = payments.find((one) => one.order.referenceCode === prescription.code);

        return {
          platformId: 1,
          date: new Date(payment.createdAt),
          branchId: prescription.branchId,
          visitId: prescription.visitId,
          branchName: prescription.branch.name,
          index,
          customerName: customer.name,
          male: customer.sex === 'Nam' && customer.birth ? moment().diff(moment(customer.birth), 'years') : null,
          female: customer.sex === 'Nữ' && customer.birth ? moment().diff(moment(customer.birth), 'years') : null,
          birth: customer.birth,
          identificationNumber: customer.identificationNumber,
          healthId: customer.healthId,
          address,
          // eslint-disable-next-line no-nested-ternary
          occupation: customer.birth ? (moment().diff(moment(customer.birth), 'years') <= 22 ? 'HSSV' : 'NVVP') : null,
          ethnicity: customer.ethnicity,
          symptom: Array.isArray(symptom) ? symptom.join(', ') : symptom,
          diagnosis: Array.isArray(diagnosis) ? diagnosis.join(', ') : diagnosis,
          prescriptionItems: sortedProducts.length ? sortedProducts
            .map((item) => ([item.group === ProductGroup.MEDICINE ? item.productName : item.technicalName,
            item.group === ProductGroup.MEDICINE ? item.quantity?.toString() : '1', item.uomName])) : null,
          doctorName: creator?.legalName || creator?.name,
        };
      })
        .filter((one) => one.doctorName && one.prescriptionItems);

      reportData.push(...data);
    }

    const updatedData = await this.prismaRead.kysely.with('rankedLog', (db) =>
      db.selectFrom('reportServiceDiagnosisAndSymptomLogs as logs')
        .selectAll('logs')
        .select(sql<number>`ROW_NUMBER() OVER (
          PARTITION BY logs.visit_id
          ORDER BY logs.created_at DESC
        )`.as('rank'))
        .where('logs.createdAt', '>=', startDay)
        .where('logs.createdAt', '<=', endDay)
        .$if(reportData.length > 0, (qb) => qb.where('logs.visitId', 'not in', reportData.map((one) => one.visitId))))
      .selectFrom('rankedLog')
      .selectAll('rankedLog')
      .where('rankedLog.rank', '=', 1)
      .execute();

    const existedVisitIds = (await this.prismaRead.reportServiceMedicalExaminationBook.findMany({
      where: {
        visitId: {
          in: updatedData.map((one) => one.visitId),
        },
      },
      select: {
        visitId: true,
      },
    })).map((one) => one.visitId);

    const filteredUpdatedData = updatedData.filter((one) => existedVisitIds.includes(one.visitId));

    await this.prismaWrite.$transaction(async (tx) => {
      await tx.reportServiceMedicalExaminationBook.deleteMany({
        where: {
          date: {
            gte: startDay,
            lte: endDay,
          },
        },
      });

      await tx.reportServiceMedicalExaminationBook.createMany({
        data: reportData,
        skipDuplicates: true,
      });

      // eslint-disable-next-line no-restricted-syntax
      for (const data of filteredUpdatedData) {
        await tx.reportServiceMedicalExaminationBook.update({
          where: { visitId: data.visitId },
          data: { diagnosis: data.diagnosis.join(', '), symptom: data.symptom.join(', ') },
        });
      }
    }, {
      timeout: 300000,
    });

    this.logger.info('Report medical examination book successfully!');
  }

  async reportMedicalExaminationBookV2(startDay: Date, endDay: Date) {
    let hasMore = true;
    let page = 0;
    const limit = 1000;

    const reportData = [];
    while (hasMore) {
      const createdPayments = await this.prismaRead.orderServicePayment.findMany({
        where: {
          createdAt: {
            gte: startDay,
            lte: endDay,
          },
          order: {
            orderType: 'SO',
            referenceCode: { not: null },
          },
        },
        select: {
          createdAt: true,
          order: {
            select: {
              referenceCode: true,
            },
          },
        },
        orderBy: {
          id: 'asc',
        },
        skip: page * limit,
        take: limit,
      });

      page += 1;

      if (createdPayments.length < limit) hasMore = false;

      const payments = createdPayments.reverse();

      const prescriptions = await this.prismaRead.clinicServicePrescription.findMany({
        where: {
          code:
            { in: payments.map((payment) => payment.order.referenceCode) },
        },
        include: {
          items: {
            where: {
              isActive: true,
            },
          },
          branch: {
            select: {
              name: true,
            },
          },
          visit: {
            select: {
              staffId: true,
              customerId: true,
            },
          },
        },
      });

      const visitIds = prescriptions.map((prescription) => prescription.visitId);

      const visits = await this.prismaRead.clinicServiceVisit.findMany({
        where: {
          id: { in: visitIds },
        },
      });

      // 2. Get customer information
      const customerIds = prescriptions.map((prescription) => prescription.visit.customerId);

      const customers = await this.prismaRead.customerServiceCustomer.findMany({
        where: {
          id: {
            in: customerIds,
          },
        },
        select: {
          id: true,
          name: true,
          healthId: true,
          ethnicity: true,
          occupation: true,
          province: true,
          district: true,
          ward: true,
          address: true,
          sex: true,
          birth: true,
          identificationNumber: true,
        },
      });

      // 3. Get examination results
      const fieldResponses = await this.prismaRead.formServiceFieldResponse.findMany({
        where: {
          response: {
            referenceCode: {
              in: visitIds.map((id) => id.toString()),
            },
            userType: UserType.STAFF,
            form: {
              type: FormType.MEDICAL_RECORD,
            },
          },
          field: {
            OR: [
              { label: { contains: 'triệu chứng', mode: 'insensitive' } },
              { label: { contains: 'chẩn đoán', mode: 'insensitive' } },
            ],
          },
          metadata: { not: null },
        },
        select: {
          fieldId: true,
          field: {
            select: {
              label: true,
            },
          },
          response: {
            select: {
              referenceCode: true,
              createdByName: true,
            },
          },
          metadata: true,
        },
      });

      // 4. Get prescription items

      const productIds = [...new Set(prescriptions.flatMap((prescription) => prescription.items.map((item) => item.productId)))];

      const products = await this.prismaRead.productServiceProduct.findMany({
        where: {
          id: { in: productIds },
          ...allRecordsCondition,
        },
        include: {
          productType: true,
        },
      });

      const creators = await this.prismaRead.authServiceUser.findMany({
        where: {
          id: { in: visits.filter((one) => one.staffId).map((one) => one.staffId) },
        },
        select: {
          id: true,
          name: true,
          legalName: true,
        },
      });

      const data = prescriptions.map((prescription, index) => {
        const customer = customers.find((c) => c.id === prescription.visit.customerId);

        const creator = creators.find((one) => one.id === prescription.visit.staffId);

        const addressArray = [customer.address, customer.ward, customer.district, customer.province];
        const address = addressArray.filter((item) => item !== null && item !== undefined && item !== '').join(', ');
        const checkupResults = fieldResponses
          .filter((cr) => cr.response.referenceCode === prescription.visitId.toString())
          .map((cr) => ({
            fieldId: cr.fieldId,
            fieldLabel: cr.field.label,
            createdByName: cr.response.createdByName,
            responseMetadata: cr.metadata,
          }));

        const prescriptionItems = prescription.items
          .map((item) => {
            const product = products.find((p) => p.id === item.productId);
            if (!product) {
              this.logger.info(`Product not found for id: ${item.productId}`);
            }
            return {
              ...item, group: product?.group, type: product?.productType.name, technicalName: product?.technicalName,
            };
          })
          .filter((pi) => (pi.group === ProductGroup.MEDICINE || pi.group === ProductGroup.SERVICE)
            && pi.type !== 'Phi vật lý' && !pi.isAdditionalItemFromOrder);

        const uniqueServiceProducts = prescriptionItems?.filter((item, itemIndex, self) => {
          if (item.group !== ProductGroup.SERVICE) return true;

          if (!item.technicalName) return true;

          return (
            itemIndex === self.findIndex((t) => t.technicalName === item.technicalName)
          );
        });

        const sortedProducts = uniqueServiceProducts?.sort((a, b) => {
          // Sort by product group first - medicines before services
          if (
            a.group === ProductGroup.SERVICE &&
            b.group !== ProductGroup.SERVICE
          ) return 1;

          if (a.group !== ProductGroup.SERVICE && b.group === ProductGroup.SERVICE) return -1;

          // For medicines, sort viên first
          if (
            a.group === ProductGroup.MEDICINE &&
            b.group === ProductGroup.MEDICINE
          ) {
            if (a.uomName === 'Viên' && b.uomName !== 'Viên') return -1;
            if (a.uomName !== 'Viên' && b.uomName === 'Viên') return 1;
          }

          // Then sort by technical name
          return (a.productName ?? '').localeCompare(b.productName ?? '');
        });

        const symptom = checkupResults
          .filter((item: any) =>
            item.fieldLabel.toLowerCase().includes('triệu chứng') && item.responseMetadata?.value)
          .map((item: any) => item.responseMetadata?.value)?.[0];

        const diagnosis = checkupResults
          .filter((item: any) =>
            item.fieldLabel.toLowerCase().includes('chẩn đoán') && item.responseMetadata?.value)
          .map((item: any) => item.responseMetadata?.value)?.[0];

        const payment = payments.find((one) => one.order.referenceCode === prescription.code);

        return {
          platformId: 1,
          date: new Date(prescription.createdAt),
          branchId: prescription.branchId,
          visitId: prescription.visitId,
          branchName: prescription.branch.name,
          index,
          customerName: customer.name,
          male: customer.sex === 'Nam' && customer.birth ? moment().diff(moment(customer.birth), 'years') : null,
          female: customer.sex === 'Nữ' && customer.birth ? moment().diff(moment(customer.birth), 'years') : null,
          birth: customer.birth,
          identificationNumber: customer.identificationNumber,
          healthId: customer.healthId,
          address,
          // eslint-disable-next-line no-nested-ternary
          occupation: customer.birth ? (moment().diff(moment(customer.birth), 'years') <= 22 ? 'HSSV' : 'NVVP') : null,
          ethnicity: customer.ethnicity,
          symptom: Array.isArray(symptom) ? symptom.join(', ') : symptom,
          diagnosis: Array.isArray(diagnosis) ? diagnosis.join(', ') : diagnosis,
          prescriptionItems: sortedProducts.length ? sortedProducts
            .map((item) => ([item.group === ProductGroup.MEDICINE ? item.productName : item.technicalName,
            item.group === ProductGroup.MEDICINE ? item.quantity?.toString() : '1', item.uomName])) : null,
          doctorName: creator?.legalName || creator?.name,
        };
      })
        .filter((one) => one.doctorName && one.prescriptionItems);

      reportData.push(...data);
    }

    const updatedData = await this.prismaRead.kysely.with('rankedLog', (db) =>
      db.selectFrom('reportServiceDiagnosisAndSymptomLogs as logs')
        .selectAll('logs')
        .select(sql<number>`ROW_NUMBER() OVER (
          PARTITION BY logs.visit_id
          ORDER BY logs.created_at DESC
        )`.as('rank'))
        .where('logs.createdAt', '>=', startDay)
        .where('logs.createdAt', '<=', endDay)
        .$if(reportData.length > 0, (qb) => qb.where('logs.visitId', 'not in', reportData.map((one) => one.visitId))))
      .selectFrom('rankedLog')
      .selectAll('rankedLog')
      .where('rankedLog.rank', '=', 1)
      .execute();

    const existedVisitIds = (await this.prismaRead.reportServiceMedicalExaminationBook.findMany({
      where: {
        visitId: {
          in: updatedData.map((one) => one.visitId),
        },
      },
      select: {
        visitId: true,
      },
    })).map((one) => one.visitId);

    const filteredUpdatedData = updatedData.filter((one) => existedVisitIds.includes(one.visitId));

    await this.prismaWrite.$transaction(async (tx) => {
      await tx.reportServiceMedicalExaminationBook.deleteMany({
        where: {
          date: {
            gte: startDay,
            lte: endDay,
          },
        },
      });

      await tx.reportServiceMedicalExaminationBook.createMany({
        data: reportData,
        skipDuplicates: true,
      });

      // eslint-disable-next-line no-restricted-syntax
      for (const data of filteredUpdatedData) {
        await tx.reportServiceMedicalExaminationBook.update({
          where: { visitId: data.visitId },
          data: { diagnosis: data.diagnosis.join(', '), symptom: data.symptom.join(', ') },
        });
      }
    }, {
      timeout: 300000,
    });

    this.logger.info('Report medical examination book successfully!');
  }

  async reportMedicine(startDay: Date, endDay: Date) {
    let hasMore = true;
    let page = 0;
    const limit = 1000;

    const reportData = [];
    while (hasMore) {
      const prescriptionItems = await this.prismaRead.clinicServicePrescriptionItem.findMany({
        where: {
          createdAt: {
            gte: startDay,
            lte: endDay,
          },
        },
        select: {
          productId: true,
          createdAt: true,
          productName: true,
          uomId: true,
          uomName: true,
          quantity: true,
          isAdditionalItemFromOrder: true,
          actualPurchaseQuantity: true,
          prescription: {
            select: {
              branchId: true,
              visit: true,
            },
          },
        },
        orderBy: {
          id: 'desc',
        },
        skip: page * limit,
        take: limit,
      });

      const productIds = prescriptionItems.map((item) => item.productId);

      const products = await this.prismaRead.productServiceProduct.findMany({
        where: {
          id: { in: productIds },
        },
        select: {
          description: true,
          id: true,
          group: true,
        },
      });

      const descriptionMap = new Map(products.map((product) => [product.id, product.description]));

      page += 1;

      if (prescriptionItems.length < limit) { hasMore = false; }

      const customers = await this.prismaRead.customerServiceCustomer.findMany({
        where: {
          id: { in: prescriptionItems.map((one) => one.prescription.visit.customerId) },
        },
        select: {
          id: true,
          name: true,
          address: true,
          ward: true,
          province: true,
          district: true,
        },
      });

      const data: Prisma.ReportServiceMedicineUncheckedCreateInput[] = prescriptionItems.filter((item) => {
        const product = products.find((p) => p.id === item.productId);
        return product?.group === ProductGroup.MEDICINE && !item.isAdditionalItemFromOrder;
      }).map((item) => {
        const customer = customers.find((c) => c.id === item.prescription.visit.customerId);

        return {
          platformId: 1,
          date: item.prescription.visit.createdAt,
          productName: item.productName,
          description: descriptionMap.get(item.productId),
          quantity: Number(item.quantity),
          uomName: item.uomName,
          customerName: customer?.name,
          customerAddress: [
            customer?.address,
            customer?.ward,
            customer?.district,
            customer?.province,
          ].filter(Boolean).join(', '),
          branchId: item.prescription.branchId,
        };
      })?.filter((one) => one.date);

      reportData.push(...data);
    }
    await this.prismaWrite.$transaction([
      this.prismaWrite.reportServiceMedicine.deleteMany({
        where: {
          date: {
            gte: startDay,
            lte: endDay,
          },
        },
      }),
      this.prismaWrite.reportServiceMedicine.createMany({
        data: reportData,
        skipDuplicates: true,
      }),
    ]);

    this.logger.info('Report medicine successfully!');
  }

  async reportNewCustomers(startDay: Date, endDay: Date) {
    let hasMore = true;
    let page = 0;
    const limit = 100;
    const platformId = 1;

    await this.prismaWrite.reportServiceNewCustomer.deleteMany({
      where: {
        firstOrderDate: {
          gte: startDay,
          lte: endDay,
        },
        platformId,
      },
    });

    while (hasMore) {
      const query = this.prismaRead.kysely
        .with('rankedCustomerFirstOrders', (cte) => cte.selectFrom('orderServiceOrders as o')
          .innerJoin('orderServicePayments as p', 'o.id', 'p.orderId')
          .where(sql<string>`CAST(o.order_type AS TEXT)`, '=', 'SO')
          .where('o.platformId', '=', platformId)
          .select(({ fn }) => [
            'o.customerId',
            'o.id as firstOrderId',
            // sql`MAX(p.created_at)`.as('first_order_payment_date'),
            fn.max('p.createdAt').as('firstOrderPaymentDate'),
            'o.totalAmount as firstOrderTotal',
            sql<number>`ROW_NUMBER() OVER (
              PARTITION BY o.customer_id
              ORDER BY MAX(p.created_at)
            )`.as('customerFirstOrderRank'),
          ])
          .orderBy('o.id asc')
          .groupBy(['o.customerId', 'o.id', 'o.totalAmount']))
        .selectFrom('customerServiceCustomers as c')
        .innerJoin('rankedCustomerFirstOrders as fo', 'c.id', 'fo.customerId')
        .leftJoin('customerServiceAutocompleteOptions as co', 'c.companySourceId', 'co.id')
        .leftJoin('customerServiceAutocompleteOptions as cc', 'c.contactChannelId', 'cc.id')
        .leftJoin('customerServiceCategories as ct', 'c.groupId', 'ct.id')
        .leftJoin('customerServiceTiers as t', 'c.tierId', 't.id')
        .where('fo.customerFirstOrderRank', '=', 1)
        .where('c.platformId', '=', platformId)
        .where('fo.firstOrderPaymentDate', '>=', startDay)
        .where('fo.firstOrderPaymentDate', '<', endDay)
        .select((eb) => [
          'c.id',
          'c.name',
          'c.phone',
          'c.email',
          'c.accumulatedPoint',
          'c.district',
          'c.province',
          'c.ward',
          'c.address',
          'c.createdAt',
          'c.updatedAt',
          'co.name as companySource',
          'cc.name as contactChannel',
          'ct.name as group',
          't.name as tier',
          'fo.firstOrderPaymentDate',
          'fo.firstOrderTotal',
          sql<number>`COALESCE((
              SELECT COUNT(*)
              FROM clinic_service_visits as cv
              WHERE cv.customer_id = c.id AND cv.is_active = true
            ), 0)`.$castTo<number>().as('totalVisits'),
          jsonArrayFrom(
            eb.selectFrom('customerServiceStaffAssignments as staff')
              .select(['staff.staffName'])
              .whereRef('staff.customerId', '=', 'c.id')
              .where('staff.isActive', '=', true),
          ).as('staffAssignments'),
          'c.studentDueDate',
          'c.sex',
          'c.birth',
        ]);

      const customers = await query
        .limit(limit)
        .offset(page * limit)
        .execute();

      page += 1;

      if (customers.length < limit) hasMore = false;

      const newCustomerData: Prisma.ReportServiceNewCustomerUncheckedCreateInput[] = customers.map((customer) => ({
        platformId: 1,
        customerId: customer.id,
        name: customer.name,
        phone: customer.phone,
        email: customer.email,
        contactChannel: customer.contactChannel,
        companySource: customer.companySource,
        group: customer.group,
        tier: customer.tier,
        assignedStaffs: customer.staffAssignments.map((one) => one.staffName)?.join(', '),
        studentDueDate: customer.studentDueDate,
        sex: customer.sex,
        birth: customer.birth,
        visitCount: Number(customer.totalVisits),
        accumulatedPoint: Number(customer.accumulatedPoint),
        firstOrderDate: customer.firstOrderPaymentDate,
        firstOrderAmount: Number(customer.firstOrderTotal),
        ward: customer.ward,
        district: customer.district,
        province: customer.province,
        address: customer.address,
        createdAt: customer.createdAt,
        updatedAt: customer.updatedAt,
      }));

      await this.prismaService.reportServiceNewCustomer.createMany({
        data: newCustomerData,
      });
    }

    await this.updateCustomers(startDay, endDay);

    this.logger.info('Report new customers successfully!');
  }

  async updateCustomers(startDay: Date, endDay: Date) {
    let hasMore = true;
    let page = 0;
    const limit = 100;
    const platformId = 1;

    while (hasMore) {
      const visits = await this.prismaService.clinicServiceVisit.findMany({
        where: {
          platformId,
          createdAt: {
            gte: startDay,
            lte: endDay,
          },
        },
        orderBy: {
          id: 'desc',
        },
        skip: page * limit,
        take: limit,
      });

      page += 1;

      if (visits.length < limit) hasMore = false;

      const customerIds = visits.map((visit) => visit.customerId);

      const customers = await this.prismaService.customerServiceCustomer.findMany({
        where: {
          id: { in: customerIds },
        },
      });

      const visitCounts = await this.prismaRead.clinicServiceVisit.groupBy({
        by: ['customerId'],
        _count: {
          id: true,
        },
        where: {
          customerId: {
            in: customerIds,
          },
          isActive: true,
        },
      });

      const visitCountMap = Object.fromEntries(
        visitCounts.map((item) => [item.customerId, item._count.id]),
      );

      const customerData = customers
        .map((customer) => [
          1,
          customer.id,
          visitCountMap[customer.id] || 0,
          customer.accumulatedPoint,
        ] as [number, number, number, number]);

      if (customerData.length > 0) {
        await updateMultiLineValues(
          this.prismaWrite,
          'report_service_new_customers',
          ['visit_count', 'accumulated_point'],
          ['platform_id', 'customer_id'],
          customerData,
        );
      }
    }
  }

  async reportNewLeads(startDay: Date, endDay: Date) {
    let hasMore = true;
    let page = 0;
    const limit = 100;
    const platformId = 1;

    await this.prismaWrite.reportServiceNewLead.deleteMany({
      where: {
        createdAt: {
          gte: startDay,
          lte: endDay,
        },
        platformId,
      },
    });

    while (hasMore) {
      const customers = await this.prismaService.customerServiceCustomer.findMany({
        where: {
          createdAt: {
            gte: startDay,
            lte: endDay,
          },
        },
        include: {
          contactChannel: true,
          companySource: true,
          group: true,
          tier: true,
          staffAssignments: true,
        },
        orderBy: {
          id: 'desc',
        },
        skip: page * limit,
        take: limit,
      });

      page += 1;

      if (customers.length < limit) hasMore = false;

      const visitCount = await this.prismaRead.clinicServiceVisit.groupBy({
        by: ['customerId'],
        _count: {
          id: true,
        },
        where: {
          customerId: {
            in: customers.map((customer) => customer.id),
          },
          isActive: true,
        },
      });

      const orders = await this.prismaRead.orderServiceOrder.findMany({
        where: {
          customerId: { in: customers.map((customer) => customer.id) },
          status: { in: [OrderStatus.PAID, OrderStatus.EXPORTED] },
        },
        orderBy: {
          createdAt: 'asc',
        },
      });

      const newCustomerData: Prisma.ReportServiceNewLeadUncheckedCreateInput[] = customers.map((customer) => ({
        platformId: 1,
        customerId: customer.id,
        name: customer.name,
        phone: customer.phone,
        email: customer.email,
        contactChannel: customer.contactChannel?.name,
        companySource: customer.companySource?.name,
        group: customer.group?.name,
        tier: customer.tier?.name,
        assignedStaffs: customer.staffAssignments.map((one) => one.staffName)?.join(', '),
        studentDueDate: customer.studentDueDate,
        sex: customer.sex,
        birth: customer.birth,
        visitCount: Number(visitCount.find((one) => one.customerId === customer.id)?._count.id ?? 0),
        firstOrderAmount: orders.find((one) => one.customerId === customer.id)?.totalAmount,
        accumulatedPoint: Number(customer.accumulatedPoint),
        ward: customer.ward,
        district: customer.district,
        province: customer.province,
        address: customer.address,
        createdAt: customer.createdAt,
        updatedAt: customer.updatedAt,
      }));

      await this.prismaService.reportServiceNewLead.createMany({
        data: newCustomerData,
        skipDuplicates: true,
      });
    }

    await this.updateLeads(startDay, endDay);

    this.logger.info('Report new leads successfully!');
  }

  async updateLeads(startDay: Date, endDay: Date) {
    let hasMore = true;
    let page = 0;
    const limit = 100;
    const platformId = 1;

    while (hasMore) {
      const visits = await this.prismaService.clinicServiceVisit.findMany({
        where: {
          platformId,
          createdAt: {
            gte: startDay,
            lte: endDay,
          },
        },
        orderBy: {
          id: 'desc',
        },
        skip: page * limit,
        take: limit,
      });

      page += 1;

      if (visits.length < limit) hasMore = false;

      const customerIds = visits.map((visit) => visit.customerId);

      // eslint-disable-next-line no-continue
      if (customerIds.length === 0) continue;

      const customers = await this.prismaService.customerServiceCustomer.findMany({
        where: {
          id: { in: customerIds },
        },
      });

      const visitCount = await this.prismaRead.clinicServiceVisit.groupBy({
        by: ['customerId'],
        _count: {
          id: true,
        },
        where: {
          customerId: {
            in: customerIds,
          },
          isActive: true,
        },
      });

      const orders = await this.prismaRead.orderServiceOrder.findMany({
        where: {
          customerId: { in: customers.map((customer) => customer.id) },
          status: { in: [OrderStatus.PAID, OrderStatus.EXPORTED] },
        },
        orderBy: {
          createdAt: 'asc',
        },
      });

      const existCustomers = await this.prismaService.reportServiceNewLead.findMany({
        where: {
          platformId,
          customerId: { in: customers.map((customer) => customer.id) },
        },
      });

      const promises = customers.map(async (customer) => {
        const existing = existCustomers.find((c) => c.customerId === customer.id);

        if (!existing) return null; // hoặc bỏ qua

        return this.prismaService.reportServiceNewLead.update({
          where: {
            platformId_customerId: {
              platformId,
              customerId: customer.id,
            },
          },
          data: {
            visitCount: visitCount.find((one) => one.customerId === customer.id)?._count.id,
            accumulatedPoint: customer.accumulatedPoint,
            firstOrderAmount: Number(orders.find((one) => one.customerId === customer.id)?.totalAmount ?? 0),
            updatedAt: new Date(customer.updatedAt),
          },
        });
      });

      await Promise.all(promises);
    }
  }

  async reportNewReferredCustomers(startDay: Date, endDay: Date) {
    let hasMore = true;
    let page = 0;
    const limit = 100;

    while (hasMore) {
      const payments = await this.prismaService.orderServicePayment.findMany({
        where: {
          createdAt: {
            gte: startDay,
            lte: endDay,
          },
        },
        include: {
          order: {
            select: {
              customerId: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
        skip: page * limit,
        take: limit,
      });

      await this.prismaService.reportServiceNewReferredCustomer.deleteMany({
        where: {
          customerId: { in: payments.map((payment) => payment.order.customerId) },
        },
      });

      page += 1;

      if (payments.length < limit) hasMore = false;

      const customers = await this.prismaService.customerServiceCustomer.findMany({
        where: {
          id: { in: payments.map((payment) => payment.order.customerId) },
          referrerCustomerId: { not: null },
        },
        include: {
          companySource: {
            select: {
              name: true,
            },
          },
          referrerCustomer: {
            select: {
              name: true,
              phone: true,
            },
          },
        },
        orderBy: {
          id: 'desc',
        },
      });

      const customerIds = [...customers.map((customer) => customer.id), ...customers.map((customer) => customer.referrerCustomerId)];

      const visits = await this.prismaService.clinicServiceVisit.findMany({
        where: {
          customerId: {
            in: customerIds,
          },
        },
        include: {
          visitMovements: {
            orderBy: {
              createdAt: 'asc',
            },
            include: {
              queue: {
                include: {
                  branch: {
                    select: {
                      name: true,
                    },
                  },
                },
              },
            },
          },
        },
        orderBy: {
          createdAt: 'asc',
        },
      });

      const prescriptions = await this.prismaService.clinicServicePrescription.findMany({
        where: {
          visitId: { in: visits.map((visit) => visit.id) },
        },
      });

      const orders = await this.prismaService.orderServiceOrder.findMany({
        where: {
          customerId: {
            in: customers.map((customer) => customer.id),
          },
          status: { in: [OrderStatus.PAID, OrderStatus.EXPORTED] },
        },
        include: {
          orderServiceItems: true,
          orderServicePayments: {
            orderBy: {
              createdAt: 'asc',
            },
          },
        },
        orderBy: {
          createdAt: 'asc',
        },
      });

      const newReferredCustomerData: Prisma.ReportServiceNewReferredCustomerUncheckedCreateInput[] = customers.map((customer) => {
        const firstVisit = visits.find((visit) => visit.customerId === customer.id);
        const firstOrder = orders.find((one) => one.customerId === customer.id);

        return {
          platformId: 1,
          customerId: customer.id,
          name: customer.name,
          phone: customer.phone,
          firstBranchName: firstVisit?.visitMovements?.[0]?.queue?.branch?.name,
          firstDoctor: prescriptions.find((prescription) => prescription.visitId === firstVisit?.id)?.createdByName,
          companySource: customer.companySource?.name,
          visitCount: visits.filter((one) => one.customerId === customer.id).length,
          accumulatedPoint: customer.accumulatedPoint,
          firstOrderDate: firstOrder?.orderServicePayments?.[0]?.createdAt
            ? new Date(firstOrder.orderServicePayments[0].createdAt)
            : null,
          firstOrderDiscount: firstOrder?.orderServiceItems?.reduce(
            (acc, curr) => acc + (curr.sellingPrice - curr.priceAfterDiscount) * curr.quantity,
            0,
          ) ?? 0,
          firstOrderAmount: firstOrder?.totalAmount ? Number(firstOrder.totalAmount) : 0,
          referrerCustomerId: customer.referrerCustomerId,
          referrerCustomerName: customer.referrerCustomer?.name,
          referrerCustomerPhone: customer.referrerCustomer?.phone,
          referrerCustomerVisitCount: visits.filter((one) => one.customerId === customer.referrerCustomerId).length,
        };
      })
        .filter((one) => one.firstBranchName);

      await this.prismaService.reportServiceNewReferredCustomer.createMany({
        data: newReferredCustomerData,
      });
    }

    this.logger.info('Report new referred customers successfully!');
  }

  async reportCustomersByContactChannel(startDay: Date, endDay: Date) {
    let hasMore = true;
    let page = 0;
    const limit = 100;

    await this.prismaService.reportServiceCustomersByChannel.deleteMany({
      where: {
        date: {
          gte: startDay,
          lte: endDay,
        },
      },
    });

    while (hasMore) {
      const customers = await this.prismaService.customerServiceCustomer.findMany({
        where: {
          createdAt: {
            gte: startDay,
            lte: endDay,
          },
        },
        orderBy: {
          id: 'desc',
        },
        skip: page * limit,
        take: limit,
      });

      page += 1;

      if (customers.length < limit) hasMore = false;

      const contactChannels = await this.prismaService.customerServiceAutocompleteOption.findMany({
        where: {
          type: OptionType.CONTACT_CHANNEL,
        },
      });

      const orders = await this.prismaService.orderServiceOrder.findMany({
        where: {
          customerId: { in: customers.map((customer) => customer.id) },
        },
      });

      const data: Prisma.ReportServiceCustomersByChannelUncheckedCreateInput[] = contactChannels.map((channel) => {
        const customerIds = customers.filter((customer) => customer.contactChannelId === channel.id)?.map((customer) => customer.id);

        const customerWithOrderIds = customerIds.filter((customerId) => orders.some((order) => order.customerId === customerId));
        const orderTotalAmount = orders.filter((one) => customerIds.includes(one.customerId)).reduce((acc, curr) => acc + Number(curr.totalAmount), 0);

        return {
          platformId: 1,
          contactChannelName: channel.name,
          customerCount: customerIds?.length,
          customerWithOrderCount: customerWithOrderIds?.length,
          orderTotalAmount,
          date: new Date(moment(startDay).format('YYYY-MM-DD')),
        };
      });

      await this.prismaService.reportServiceCustomersByChannel.createMany({
        data,
      });
    }

    this.logger.info('Report customers by channel successfully!');
  }

  private async reportCustomersByArrivalTime(startDay: Date, endDay: Date) {
    let hasMore = true;
    let page = 0;
    const limit = 100;

    await this.prismaService.reportServiceArrival.deleteMany({
      where: {
        date: new Date(moment.tz(startDay, this.timezone).format('YYYY-MM-DD')),
      },
    });

    while (hasMore) {
      const visits = await this.prismaService.clinicServiceVisit.findMany({
        where: {
          createdAt: {
            gte: startDay,
            lte: endDay,
          },
        },
        include: {
          visitMovements: {
            include: {
              queue: {
                include: {
                  branch: {
                    select: {
                      id: true,
                      name: true,
                    },
                  },
                },
              },
            },
            orderBy: {
              createdAt: 'asc',
            },
          },
        },
        orderBy: {
          id: 'desc',
        },
        skip: page * limit,
        take: limit,
      });

      page += 1;

      if (visits.length < limit) hasMore = false;

      const customers = await this.prismaService.customerServiceCustomer.findMany({
        where: {
          id: {
            in: visits.map((visit) => visit.customerId),
          },
        },
      });

      const createData: Prisma.ReportServiceArrivalCreateInput[] = [];

      visits.forEach((visit) => {
        const customerGroupId = customers.find((one) => one.id === visit.customerId)?.groupId;

        const hour = moment(visit.createdAt).tz(this.timezone).hour();

        const found = createData.find((one) => one.branchId === visit.visitMovements?.[0]?.queue?.branch?.id
          && one.groupId === customerGroupId && one.time === `${hour}-${hour + 1}`);

        if (!found) {
          createData.push({
            platformId: 1,
            date: new Date(moment.tz(startDay, this.timezone).format('YYYY-MM-DD')),
            branchId: visit.visitMovements?.[0]?.queue?.branch?.id,
            branchName: visit.visitMovements?.[0]?.queue?.branch?.name,
            groupId: customerGroupId,
            time: `${hour}-${hour + 1}`,
            count: 1,
          });
        } else {
          found.count += 1;
        }
      });

      await this.prismaService.reportServiceArrival.createMany({
        data: createData,
      });
    }
  }

  async reportClinicUsage(startDay: Date, endDay: Date) {
    const hasMore = true;
    let page = 0;
    const limit = 1000;
    const platformId = 1;

    await this.prismaWrite.reportServiceClinicUsage.deleteMany({
      where: {
        dateCreated: {
          gte: startDay,
          lt: endDay,
        },
      },
    });

    while (hasMore) {
      const result = await this.reportsRepository.reportClinicUsagesRawDataUsingPrisma(
        platformId,
        {
          from: startDay,
          to: endDay,
        },
        limit,
        page * limit,
      );

      if (!(result.length > 0)) break;
      page += 1;
      await this.prismaWrite.reportServiceClinicUsage.createMany({
        data: result,
        skipDuplicates: true,
      });
    }
  }

  async reportStaffCommissionByOrder(startDay: Date, endDay: Date) {
    const hasMore = true;
    let page = 0;
    const limit = 100;
    const platformId = 1;

    await this.prismaWrite.reportServiceStaffOrderCommission.deleteMany({
      where: {
        dateCreatedAt: {
          gte: startDay,
          lt: endDay,
        },
      },
    });

    while (hasMore) {
      const result = await this.reportsRepository.reportStaffCommissionByOrder(platformId, {
        from: startDay,
        to: endDay,
      }, limit, page);
      if (!(result.length > 0)) break;
      page += 1;
      await this.prismaService.reportServiceStaffOrderCommission.createMany({
        data: result.filter((item) => item !== null),
        skipDuplicates: true,
      });
    }

    this.logger.info('Report staff commission by order successfully!');
  }

  async reportCommissionOfFirstOrder(startDay: Date, endDay: Date) {
    const platformId = 1;

    const hasMore = true;
    let offset = 0;
    const limit = 1000;

    // Delete all records in the range
    await this.prismaWrite.reportServiceFirstOrderCommission.deleteMany({
      where: {
        orderPaidAt: {
          gte: startDay,
          lt: endDay,
        },
      },
    });

    // Loop through all records
    while (hasMore) {
      this.logger.info(`Report first order commission offset ${offset}`);

      const data = await this.reportsRepository.reportFirstOrderCommissionV2({
        platformId,
        from: startDay,
        to: endDay,
        offset,
        limit,
      });

      if (data.length === 0) break;

      offset += limit;

      // Insert into the report table
      await this.prismaWrite.reportServiceFirstOrderCommission.createMany({
        data: data.map((one) => ({
          platformId: 1,
          orderId: one.orderId,
          orderCode: one.orderCode,
          customerId: one.customerId,
          customerName: one.customerName,
          customerPhone: one.customerPhone,
          customerEmail: one.customerEmail,
          orderPaidAt: one.paidAt,
          orderTotalAmount: one.totalAmount,
          creatorIdOfCustomer: one.customerCreatorId,
          creatorNameOfCustomer: one.customerCreatorName,
          creatorTitleIdOfCustomer: one.customerCreatorTitleId,
          creatorTitleNameOfCustomer: one.customerCreatorTitleName,
          hasVipService: one.commissionProducts !== null,
          vipServiceTypeId: one.vipServiceTypeId,
          vipServiceTypeName: one.vipServiceTypeCode,
          vipServiceProducts: one.commissionProducts !== null ? one.commissionProducts : [],
          vipServiceCommissionAmount: one.vipServiceTypeCommissionAmount || 0,
          orderCommissionAmount: one.orderBasedCommissionAmount || 0,
          totalCommissionAmount: (one.orderBasedCommissionAmount || 0) + (one.vipServiceTypeCommissionAmount || 0),
        })),
        skipDuplicates: true,
      });
    }

    this.logger.info('Report first order commission successfully!');
  }

  async reportCommissionRevenueConsultant(startDay: Date, endDay: Date) {
    const hasMore = true;
    let page = 0;
    const limit = 500;
    const platformId = 1;
    let orderData = [];

    // insert order selling
    while (hasMore) {
      const { result, hasMore: hasMoreOrderSelling } = await this.reportService.reportCommissionOrderSellingConsultant(
        platformId,
        {
          from: startDay,
          to: endDay,
        },
        limit,
        page * limit,
      );

      if (!hasMoreOrderSelling) break;
      page += 1;
      orderData.push(...result);
    }

    const chunks = chunkArray(orderData.filter(Boolean), limit);

    await this.prismaWrite.reportServiceCommissionRevenueConsultant.deleteMany({
      where: {
        paymentDate: {
          gte: startDay,
          lte: endDay,
        },
        orderCode: {
          not: {
            startsWith: 'SOR',
          },
        },
      },
    });

    // eslint-disable-next-line no-restricted-syntax
    for (const dataChunk of chunks) {
      await this.prismaWrite.reportServiceCommissionRevenueConsultant.createMany({
        data: dataChunk,
        skipDuplicates: true,
      });
    }

    // reset params
    page = 0;
    orderData = [];
    // insert order return
    while (hasMore) {
      const { result, hasMore: hasMoreOrderReturn } = await this.reportService.reportCommissionOrderReturnConsultant(
        platformId,
        {
          from: startDay,
          to: endDay,
        },
        limit,
        page * limit,
      );
      if (!hasMoreOrderReturn) break;
      page += 1;
      orderData.push(...result);
    }

    await this.prismaWrite.reportServiceCommissionRevenueConsultant.deleteMany({
      where: {
        paymentDate: {
          gte: startDay,
          lte: endDay,
        },
        orderCode: {
          startsWith: 'SOR',
        },
      },
    });

    await this.prismaWrite.reportServiceCommissionRevenueConsultant.createMany({
      data: orderData.filter((item) => item !== null),
      skipDuplicates: true,
    });
  }

  async reportProductRepurchaseReminder(startDay: Date, endDay: Date) {
    const batchSize = 1000;

    // eslint-disable-next-line no-restricted-syntax
    let hasMore = true;
    let offset = 0;

    await this.prismaWrite.reportServiceProductRepurchaseReminder.deleteMany({
      where: {
        createdAt: {
          gte: startDay,
          lt: endDay,
        },
      },
    });

    while (hasMore) {
      // Truy vấn từ materialized view
      const reportData = await this.prismaRead.$queryRawUnsafe<CustomerLastPurchases[]>(`
            SELECT
                clp.*,
                CAST(EXTRACT(DAY FROM (CURRENT_TIMESTAMP - last_purchase_date)) AS INTEGER) AS used_days
            FROM report_service_customer_last_purchases clp
            WHERE
                EXTRACT(DAY FROM (CURRENT_TIMESTAMP - last_purchase_date)) / NULLIF(estimated_usage_time, 0)
                BETWEEN ${REPURCHASE_THRESHOLDS.MINIMUM_USAGE_RATIO} AND ${REPURCHASE_THRESHOLDS.MAXIMUM_USAGE_RATIO}
            ORDER BY clp.last_purchase_date desc
            LIMIT ${batchSize} OFFSET ${offset};
        `);

      if (reportData.length === 0) {
        hasMore = false;
        break;
      }

      await this.prismaWrite.reportServiceProductRepurchaseReminder.createMany({
        data: reportData.map((one) => ({
          branchId: one.branch_id,
          branchName: one.branch_name,
          customerId: one.customer_id,
          customerName: one.customer_name,
          customerPhone: one.customer_phone,
          productId: one.product_id,
          productName: one.product_name,
          productQuantity: Number(one.product_quantity),
          orderCode: one.order_code,
          usedDay: Number(one.used_days),
          routineId: one.routine_id,
          routineValue: one.routine_value,
          lastPurchaseDate: one.last_purchase_date,
          expectedDay: Number(one.estimated_usage_time),
          createdAt: new Date(),
          platformId: 1,
          date: startDay,
        })),
        skipDuplicates: true,
      });

      offset += batchSize;

      if (reportData.length < batchSize) {
        hasMore = false;
      }
    }

    this.logger.info(`Completed processing for ${startDay.toISOString()}`);
  }

  async reportRevenueSummary(startDay: Date, endDay: Date) {
    await this.prismaWrite.reportServiceRevenueSummary.deleteMany({
      where: {
        date: {
          gte: startDay,
          lt: endDay,
        },
      },
    });

    const reportCustomerData = await this.prismaRead.kysely
      .with('customerOrders', (db) =>
        db.selectFrom('orderServiceOrders as oso1')
          .innerJoin('orderServicePayments as osp', 'osp.orderId', 'oso1.id')
          .where(
            (eb) => eb.exists(
              eb.selectFrom('orderServicePayments as osp_filter')
                .whereRef('osp_filter.orderId', '=', 'oso1.id')
                .where('osp_filter.createdAt', '>=', startDay)
                .where('osp_filter.createdAt', '<', endDay),
            ),
          )
          .select([
            'oso1.customerId',
            'oso1.branchId',
            sql`MAX(osp.created_at)`.as('createdAt'),
            sql<number>`COUNT(DISTINCT oso1.id)`.as('totalOrders'),
            sql<boolean>`NOT EXISTS (
              SELECT 1 
              FROM order_service_orders prev 
              JOIN order_service_payments AS prev_osp ON prev_osp.order_id = prev.id
              WHERE prev.customer_id = oso1.customer_id 
              AND prev_osp.created_at < ${startDay}
              LIMIT 1
              )`.as('isNew'),
          ])
          .where(sql<string>`CAST(oso1.order_type AS TEXT)`, '=', 'SO')
          .where(sql<string>`CAST(oso1.status AS TEXT)`, 'in', ['PAID', 'EXPORTED'])
          .where('oso1.platformId', '=', this.platformId)
          .where('oso1.branchId', 'not in', TEST_BRANCH_IDS)
          .where('oso1.warehouseId', 'not in', TEST_WAREHOUSE_IDS)
          .groupBy(['oso1.customerId', 'oso1.branchId']))
      .selectFrom('customerOrders')
      .leftJoin('orderServiceCategories as branch', 'branch.id', 'customerOrders.branchId')
      .select([
        'branch.id as branchId',
        'branch.name as branchName',
        sql<number>`SUM(CASE WHEN is_new THEN 1 ELSE 0 END)`.as('newCustomerCount'),
        sql<number>`COUNT(DISTINCT customer_id) - SUM(CASE WHEN is_new THEN 1 ELSE 0 END)`.as('oldCustomerCount'),
      ])
      .groupBy(['branch.id', 'branch.name'])
      .execute();

    const reportAmountData = await this.prismaRead.kysely
      .selectFrom('reportServiceRevenueByOrders as rsor')
      .select([
        sql<number>`CAST(
            SUM(
              CASE 
                WHEN CAST(rsor.order_type AS TEXT) = 'SO' THEN rsor.actual_received_amount 
                WHEN CAST(rsor.order_type AS TEXT) = 'SOR' THEN -rsor.actual_received_amount 
                ELSE 0 
              END
            ) AS BIGINT)`.as('amount'),
        'rsor.branchName',
        'rsor.branchId',
        sql<string>`DATE(rsor.date)`.as('formattedDate'),
      ])
      .where('rsor.date', '>=', startDay)
      .where('rsor.date', '<', endDay)
      .where('rsor.branchId', 'is not', null)
      .groupBy(['rsor.branchId', 'rsor.branchName', 'formattedDate'])
      .execute();

    const reportData = reportAmountData.map((amountData) => {
      const customerData = reportCustomerData.find((customer) => customer.branchId === amountData.branchId);

      return {
        platformId: 1,
        date: new Date(amountData.formattedDate),
        branchId: amountData.branchId,
        branchName: amountData.branchName,
        newCustomerCount: Number(customerData?.newCustomerCount || 0),
        oldCustomerCount: Number(customerData?.oldCustomerCount || 0),
        amount: Number(amountData.amount || 0),
      };
    });

    await this.prismaWrite.reportServiceRevenueSummary.createMany({
      data: reportData,
      skipDuplicates: true,
    });
  }

  async reportOrdersByBranchForAssignedStaff(startDay: Date, endDay: Date) {
    let hasMore = true;
    let page = 0;
    const limit = 1000;

    await this.prismaWrite.reportServiceOrdersByBranchForAssignedStaff.deleteMany({
      where: {
        date: new Date(endDay),
      },
    });

    while (hasMore) {
      // Get all orders
      const orders = await this.prismaRead.kysely
        .with('paymentDates', (cte) =>
          cte.selectFrom('orderServicePayments')
            .groupBy('orderId')
            .having((q) => q.between(sql`MAX(created_at)`, startDay, endDay))
            .select([
              'orderId',
              sql<Date>`DATE(MAX(created_at)::timestamptz AT TIME ZONE ${TIMEZONE_VN})`.as('paymentDate'),
            ])
            .orderBy('orderId asc'))
        .with('staffCustomers', (cte) =>
          cte.selectFrom('customerServiceStaffAssignments')
            .where('isActive', '=', true)
            .select(['customerId', 'staffId']))
        .selectFrom('paymentDates as pd')
        .innerJoin('orderServiceOrders as oso', 'pd.orderId', 'oso.id')
        .innerJoin('staffCustomers as sc', 'oso.customerId', 'sc.customerId')
        .innerJoin('authServiceUsers as users', 'users.id', 'sc.staffId')
        .innerJoin('categoryServiceCategories as csc', 'csc.id', 'oso.branchId')
        .where('oso.isActive', '=', true)
        .where('oso.platformId', '=', this.platformId)
        .where(sql<string>`CAST(oso.order_type AS TEXT)`, '=', OrderType.SO)
        .where(sql<string>`CAST(oso.status AS TEXT)`, 'in', ['PAID', 'EXPORTED'])
        .select((sub) => [
          'users.id as staffId',
          'users.name as staffName',
          'oso.branchId',
          'csc.name as branchName',
          'pd.paymentDate',
          sub.fn.count<number>('oso.id').distinct().as('orderCount'),
        ])
        .groupBy([
          'pd.paymentDate',
          'users.id',
          'oso.branchId',
          'csc.name',
        ])
        .limit(limit)
        .offset(page * limit)
        .execute();

      page += 1;
      if (orders.length === 0) { hasMore = false; }

      await this.prismaWrite.reportServiceOrdersByBranchForAssignedStaff.createMany({
        data: orders.map((order) => ({
          platformId: 1,
          date: order.paymentDate,
          assignedStaffId: order.staffId,
          assignedStaffName: order.staffName,
          branchId: order.branchId,
          branchName: order.branchName,
          orderCount: Number(order.orderCount),
        })),
        skipDuplicates: true,
      });
    }
    this.logger.info('Report orders by branch for customer creator successfully!');
  }

  async updateRatingReportClinicUsage(startDay: Date, endDay: Date) {
    const reviews = await this.prismaRead.clinicServiceReview.findMany({
      where: {
        platformId: this.platformId,
        refId: {
          not: null,
        },
        createdAt: {
          gte: startDay,
          lt: endDay,
        },
      },
      select: {
        id: true,
        refId: true,
        rating: true,
        note: true,
        branchId: true,
        visit: {
          select: {
            clinicServiceServiceUsage: {
              where: {
                isActive: true,
                status: ServiceUsage.DONE,
              },
              select: {
                product: {
                  select: {
                    orderId: true,
                    productId: true,
                    productName: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    const ratingData = reviews.flatMap((review) => {
      const usages = review.visit?.clinicServiceServiceUsage;

      if (!usages?.length) {
        return [];
      }

      return usages
        .filter((usage) => usage.product?.orderId && usage.product?.productId)
        .map((usage) => [
          usage.product.orderId,
          usage.product.productName,
          review.refId,
          review.rating,
          review.note,
          recipeCommissionRate(review.rating, review.note) ?? 0,
        ] as [number, string, number, number, string, number]);
    });

    if (ratingData.length > 0) {
      await updateMultiLineValues(
        this.prismaWrite,
        'report_service_clinic_usages',
        ['rating_star', 'rating_note', 'commission_rate'],
        ['order_id', 'product_service_name', 'created_by_id'],
        ratingData,
      );

      // Thực hiện update commission_received
      const uniqueOrderIds = [...new Set(ratingData.map((row) => row[0]))];
      const updateCommissionReceivedSql = `
          UPDATE report_service_clinic_usages 
          SET commission_received = commission_rate * commission
          WHERE order_id IN (${uniqueOrderIds.join(',')})
        `;

      await this.prismaWrite.$executeRawUnsafe(updateCommissionReceivedSql);
    }
  }

  async reportServiceWarehouseInventory(startDay: Date, endDay: Date) {
    // Do NOT initialize lastUpdateTime here - it will be set only after barcode job completes successfully
    // If it doesn't exist, it means no job has completed yet, which is correct behavior
    // The lastUpdateTime will be preserved during job execution, showing the last successful completion time

    const exportWarehouse = await this.prismaRead.kysely
      .selectFrom('warehouseServiceExportTransactions as wset')
      .leftJoin('warehouseServiceExportRequests as wser', 'wser.id', 'wset.requestId')
      .leftJoin('warehouseServiceCategories as exportWarehouse', 'exportWarehouse.id', 'wser.warehouseId')
      .leftJoin('warehouseServiceCategories as type', 'type.id', 'wser.typeId')
      .leftJoin('warehouseServiceExportTransactionItems as wseti', 'wseti.transactionId', 'wset.id')
      .leftJoin('warehouseServiceBarcodes as wsb', 'wsb.id', 'wseti.barcodeId')
      .leftJoin('warehouseServiceWarehouseTransfers as wswt', 'wswt.code', 'wser.referenceCode')
      .leftJoin('warehouseServiceCategories as importWarehouse', 'importWarehouse.id', 'wswt.importWarehouseId')
      .leftJoin('orderServiceOrders as oso', 'oso.code', 'wser.referenceCode')
      .leftJoin('orderServiceCategories as branch', 'branch.id', 'oso.branchId')
      .select([
        'importWarehouse.id as importWarehouseId',
        'importWarehouse.name as importWarehouseName',
        'branch.id as branchId',
        'branch.name as branchName',
        'exportWarehouse.id as warehouseId',
        'exportWarehouse.name as warehouseName',
        'type.id as typeId',
        'type.name as typeName',
        'wsb.productId',
        'wsb.productName',
        'wsb.sku as productSku',
        sql<number>`CAST(SUM(wseti.quantity) AS INTEGER)`.as('totalQuantity'),
      ])
      .where('wser.isActive', '=', true)
      .where('wset.platformId', '=', this.platformId)
      .where('type.name', '!=', ExportTypeNames.ZONE_TRANSFER)
      .where(sql<string>`CAST(wset.status AS TEXT)`, '=', 'DONE')
      .where('wset.updatedAt', '>=', startDay)
      .where('wset.updatedAt', '<', endDay)
      .groupBy([
        'exportWarehouse.id',
        'exportWarehouse.name',
        'branch.id',
        'branch.name',
        'importWarehouse.id',
        'importWarehouse.name',
        'wsb.productId',
        'wsb.productName',
        'wsb.sku',
        'type.id',
        'type.name',
      ])
      .execute();

    const importWarehouse = await this.prismaRead.kysely
      .selectFrom('warehouseServiceImportTransactions as wsit')
      .leftJoin('warehouseServiceImportRequests as wsir', 'wsir.id', 'wsit.requestId')
      .leftJoin('warehouseServiceCategories as importWarehouse', 'importWarehouse.id', 'wsir.warehouseId')
      .leftJoin('warehouseServiceCategories as type', 'type.id', 'wsir.typeId')
      .leftJoin('warehouseServiceImportTransactionItems as wsiti', 'wsit.id', 'wsiti.transactionId')
      .leftJoin('warehouseServiceBarcodes as wsb', 'wsb.id', 'wsiti.barcodeId')
      .leftJoin('warehouseServiceWarehouseTransfers as wswt', 'wswt.code', 'wsir.referenceCode')
      .leftJoin('warehouseServiceCategories as exportWarehouse', 'exportWarehouse.id', 'wswt.exportWarehouseId')
      .leftJoin('orderServiceOrders as oso', 'oso.code', 'wsir.referenceCode')
      .leftJoin('orderServiceCategories as branch', 'branch.id', 'oso.branchId')
      .select([
        'importWarehouse.id as warehouseId',
        'importWarehouse.name as warehouseName',
        'exportWarehouse.id as exportWarehouseId',
        'exportWarehouse.name as exportWarehouseName',
        'branch.id as branchId',
        'branch.name as branchName',
        'type.id as typeId',
        'type.name as typeName',
        'wsb.productId',
        'wsb.productName',
        'wsb.sku as productSku',
        sql<number>`CAST(SUM(wsiti.quantity) AS INTEGER)`.as('totalQuantity'),
      ])
      .where('wsir.isActive', '=', true)
      .where('wsit.platformId', '=', this.platformId)
      .where(sql<string>`CAST(wsit.status AS TEXT)`, '=', 'DONE')
      .where('type.name', '!=', ImportTypeNames.ZONE_TRANSFER)
      .where('wsit.updatedAt', '>=', startDay)
      .where('wsit.updatedAt', '<', endDay)
      .groupBy([
        'importWarehouse.id',
        'importWarehouse.name',
        'exportWarehouse.id',
        'exportWarehouse.name',
        'type.id',
        'type.name',
        'branch.id',
        'branch.name',
        'wsb.productId',
        'wsb.productName',
        'wsb.sku',
      ])
      .execute();

    const warehouseInventory = new Map<string, any>();
    // Process export warehouse data
    exportWarehouse.forEach((item) => {
      const key = `${item.warehouseId}-${item.productId}`;

      if (!warehouseInventory.has(key)) {
        warehouseInventory.set(key, {
          warehouseId: item.warehouseId,
          warehouseName: item.warehouseName,
          productId: item.productId,
          productName: item.productName,
          productSku: item.productSku,
          totalQuantityExport: 0,
          totalQuantityImport: 0,
          transfers: [],
        });
      }

      const record = warehouseInventory.get(key);
      record.totalQuantityExport += item.totalQuantity;
      record.transfers.push({
        action: 'EXPORT',
        typeId: item.typeId,
        typeName: item.typeName,
        quantity: item.totalQuantity,
        targetWarehouseId: item.importWarehouseId,
        targetWarehouseName: item.importWarehouseName,
        branchId: item.branchId,
        branchName: item.branchName,
        platformId: this.platformId,
      });
    });

    // Process import warehouse data
    importWarehouse.forEach((item) => {
      const key = `${item.warehouseId}-${item.productId}`;

      if (!warehouseInventory.has(key)) {
        warehouseInventory.set(key, {
          warehouseId: item.warehouseId,
          warehouseName: item.warehouseName,
          productId: item.productId,
          productName: item.productName,
          productSku: item.productSku,
          totalQuantityExport: 0,
          totalQuantityImport: 0,
          transfers: [],
        });
      }

      const record = warehouseInventory.get(key);
      record.totalQuantityImport += item.totalQuantity;
      record.transfers.push({
        action: 'IMPORT',
        typeId: item.typeId,
        typeName: item.typeName,
        quantity: item.totalQuantity,
        targetWarehouseId: item.exportWarehouseId,
        targetWarehouseName: item.exportWarehouseName,
        branchId: item.branchId,
        branchName: item.branchName,
        platformId: this.platformId,
      });
    });

    // Get product stock
    const productStocks = await this.prismaRead.kysely
      .selectFrom('warehouseServiceBarcodes as wsb')
      .leftJoin('warehouseServiceBarcodeStocks as wsbs', 'wsbs.barcodeId', 'wsb.id')
      .select((eb) => [
        'wsb.productId',
        'wsb.sku',
        'wsbs.warehouseId',
        sql<number>`CAST(SUM(wsbs.quantity) AS INTEGER)`.as('totalQuantity'),

        jsonObjectFrom(
          eb.selectFrom('warehouseServiceCategories as wsc')
            .whereRef('wsc.id', '=', 'wsbs.warehouseId')
            .select(['wsc.id', 'wsc.name']),
        ).as('warehouse'),
      ])
      .where('wsb.platformId', '=', this.platformId)
      .where('wsbs.warehouseId', 'is not', null)
      .groupBy([
        'wsb.productId',
        'wsb.sku',
        'wsbs.warehouseId',
      ])
      .execute();

    const productIds = [...new Set(productStocks.map((stock) => stock.productId))];

    const products = await this.prismaRead.productServiceProduct.findMany({
      where: {
        id: {
          in: productIds,
        },
        ...allRecordsCondition,
      },
      select: {
        id: true,
        name: true,
        sku: true,
        brand: true,
        supplier: true,
        uomId: true,
        unitMeasurement: {
          select: {
            name: true,
          },
        },
      },
    });

    const productPrices = await this.prismaRead.purchasingServicePrice.findMany({
      where: {
        productId: {
          in: productIds,
        },
        isActive: true,
        supplier: {
          isActive: true,
        },
      },
      select: {
        productId: true,
        price: true,
        supplier: true,
      },
    });

    const nextDayReports = await this.prismaRead.reportServiceWarehouseInventory.findMany({
      where: {
        date: {
          gt: endDay,
        },
        isActive: true,
      },
      orderBy: {
        date: 'asc',
      },
      distinct: ['productId', 'warehouseId'],
    });

    const inventoryData = productStocks.map((productStock) => {
      const product = products.find((p) => p.id === productStock.productId);
      const nextDayReport = nextDayReports.find((report) =>
        report.productId === productStock.productId &&
        report.warehouseId === productStock.warehouseId);

      const warehouseData = warehouseInventory.get(`${productStock.warehouseId}-${productStock.productId}`);

      const endingQuantity = (nextDayReport?.beginningQuantity !== null && nextDayReport?.beginningQuantity !== undefined) ?
        nextDayReport.beginningQuantity :
        productStock.totalQuantity || 0;

      const beginningQuantity = endingQuantity -
        (warehouseData?.totalQuantityImport || 0) +
        (warehouseData?.totalQuantityExport || 0);

      const productPrice = productPrices.filter((price) => price.productId === productStock.productId);

      return {
        date: startDay,
        platformId: this.platformId,
        warehouseId: productStock.warehouseId,
        productId: productStock.productId,
        uomId: product?.uomId || null,
        uomName: product?.unitMeasurement?.name || null,
        brandId: product?.brand?.id,
        brandName: product?.brand?.name,
        supplierId: [...new Set(productPrice.map((price) => price.supplier.id))],
        supplierName: [...new Set(productPrice.map((price) => price.supplier.name))],
        warehouseName: productStock.warehouse.name,
        productName: product.name,
        productSku: product.sku,
        totalQuantityExport: warehouseData?.totalQuantityExport || 0,
        totalQuantityImport: warehouseData?.totalQuantityImport || 0,
        beginningQuantity,
        endingQuantity,
      };
    });

    await this.prismaWrite.$transaction(async (prisma) => {
      await prisma.reportServiceWarehouseInventory.updateMany({
        where: {
          date: {
            gte: startDay,
            lt: endDay,
          },
          isActive: true,
        },
        data: {
          isActive: false,
        },
      });

      await prisma.reportServiceWarehouseInventory.createMany({
        data: inventoryData,
      });

      const inventoryRecords = await prisma.reportServiceWarehouseInventory.findMany({
        where: {
          date: startDay,
          platformId: this.platformId,
          isActive: true,
        },
        select: {
          id: true,
          productId: true,
          warehouseId: true,
        },
      });

      const transfersData = Array.from(warehouseInventory.values()).flatMap((item) => {
        const inventory = inventoryRecords.find(
          (record) => record.productId === item.productId && record.warehouseId === item.warehouseId,
        );

        if (!inventory) return [];

        return item.transfers.map((transfer) => ({
          ...transfer,
          inventoryId: inventory.id,
          platformId: this.platformId,
        }));
      });

      await prisma.reportServiceWarehouseInventoryTransfer.createMany({
        data: transfersData,
      });
    }, {
      timeout: 180000,
    });

    // Run barcode job asynchronously via queue to avoid timeout
    // Job ID is stored in cache so we can check its status
    const barcodeJob = await this.reportQueue.add('reportServiceWarehouseInventoryBarcode', {
      startDay,
      endDay,
    }, {
      priority: 1,
      removeOnComplete: true,
      removeOnFail: true,
      attempts: 1,
      delay: 0,
      backoff: { type: 'fixed', delay: 2000 },
    });

    // Store job ID and status in cache for status checking
    const dateKey = moment.tz(startDay, this.timezone).format('YYYY-MM-DD');
    const cacheKey = `barcodeJob_${this.platformId}_${dateKey}`;
    await this.cacheManager.set(cacheKey, {
      jobId: barcodeJob.id,
      status: 'running',
      createdAt: new Date(),
      completedAt: null,
    }, { ttl: 3600 }); // Cache for 1 hour (ttl in seconds)

    // Update last update time after main job completes (barcode job runs asynchronously)
    // This will be updated again after barcode job completes successfully
    const lastUpdateCacheKey = `reportWarehouseInventory_lastUpdateTime`;
    await this.cacheManager.set(lastUpdateCacheKey, Date.now(), { ttl: 10 * 365 * 24 * 60 * 60 }); // 10 years in seconds
  }

  async reportServiceWarehouseInventoryBarcode(startDay: Date, endDay: Date) {
    const dateKey = moment.tz(startDay, this.timezone).format('YYYY-MM-DD');
    const cacheKey = `barcodeJob_${this.platformId}_${dateKey}`;
    const batchSize = 2000; // Reduced batch size to reduce connection pool pressure
    const insertBatchSize = 1000; // Reduced insert batch size
    const queryDelayMs = 50; // Delay between queries to allow connection release

    try {
      this.logger.info(`Starting barcode job for date: ${dateKey}`);

      // Get reference data sequentially to reduce concurrent connection usage
      // Execute queries one by one instead of Promise.all to avoid connection pool exhaustion
      this.logger.info('Fetching export warehouses data...');
      const exportWarehouses = await this.prismaRead.kysely
        .selectFrom('warehouseServiceExportTransactions as wset')
        .innerJoin('warehouseServiceExportTransactionItems as wseti', 'wseti.transactionId', 'wset.id')
        .leftJoin('warehouseServiceExportRequests as wser', 'wser.id', 'wset.requestId')
        .leftJoin('warehouseServiceBarcodes as wsb', 'wsb.id', 'wseti.barcodeId')
        .select([
          'wser.warehouseId',
          'wsb.productId',
          'wseti.barcodeId',
          sql<number>`CAST(SUM(wseti.quantity) AS INTEGER)`.as('totalExportQuantity'),
        ])
        .where('wser.isActive', '=', true)
        .where(sql<string>`CAST(wset.status AS TEXT)`, '=', 'DONE')
        .where('wset.createdAt', '>=', new Date(startDay))
        .where('wset.createdAt', '<', new Date(endDay))
        .groupBy([
          'wser.warehouseId',
          'wsb.productId',
          'wseti.barcodeId',
        ])
        .execute();

      await new Promise(resolve => setTimeout(resolve, queryDelayMs));

      this.logger.info('Fetching import warehouses data...');
      const importWarehouses = await this.prismaRead.kysely
        .selectFrom('warehouseServiceImportTransactions as wsit')
        .leftJoin('warehouseServiceImportRequests as wsir', 'wsir.id', 'wsit.requestId')
        .leftJoin('warehouseServiceImportTransactionItems as wsiti', 'wsiti.transactionId', 'wsit.id')
        .leftJoin('warehouseServiceBarcodes as wsb', 'wsb.id', 'wsiti.barcodeId')
        .select([
          'wsir.warehouseId',
          'wsb.productId',
          'wsiti.barcodeId',
          sql<number>`CAST(SUM(wsiti.quantity) AS INTEGER)`.as('totalImportQuantity'),
        ])
        .where('wsir.isActive', '=', true)
        .where(sql<string>`CAST(wsit.status AS TEXT)`, '=', 'DONE')
        .where('wsit.createdAt', '>=', new Date(startDay))
        .where('wsit.createdAt', '<', new Date(endDay))
        .groupBy([
          'wsir.warehouseId',
          'wsb.productId',
          'wsiti.barcodeId',
        ])
        .execute();

      await new Promise(resolve => setTimeout(resolve, queryDelayMs));

      this.logger.info('Fetching today reports...');
      const todayReports = await this.prismaRead.reportServiceWarehouseInventory.findMany({
        where: {
          date: startDay,
          isActive: true,
        },
        select: {
          id: true,
          warehouseId: true,
          productId: true,
        },
      });

      await new Promise(resolve => setTimeout(resolve, queryDelayMs));

      this.logger.info('Fetching next day reports...');
      const nextDayReports = await this.prismaRead.kysely
        .selectFrom('reportServiceWarehouseInventoryBarcodes as b')
        .innerJoin('reportServiceWarehouseInventories as inventory', 'inventory.id', 'b.inventoryId')
        .where('inventory.isActive', '=', true)
        .where('inventory.date', '>', new Date(endDay))
        .selectAll('b')
        .select([
          'inventory.warehouseId',
          'inventory.productId',
        ])
        .orderBy(['b.barcodeId', 'inventory.warehouseId', 'inventory.date'])
        .execute();

      if (!todayReports.length) {
        // Mark job as completed even if no reports
        const existingStatus = await this.cacheManager.get<any>(cacheKey);
        if (existingStatus) {
          await this.cacheManager.set(cacheKey, {
            ...existingStatus,
            status: 'completed',
            completedAt: new Date(),
          }, { ttl: 3600 }); // Cache for 1 hour (ttl in seconds)
        }
        // Update last update time even when no reports found (job completed successfully)
        const lastUpdateCacheKey = `reportWarehouseInventory_lastUpdateTime`;
        await this.cacheManager.set(lastUpdateCacheKey, Date.now(), { ttl: 10 * 365 * 24 * 60 * 60 }); // 10 years in seconds
        this.logger.info(`No reports found for date: ${dateKey}, job completed`);
        return;
      }

      // Prepare reference maps with optimized memory usage
      // Use Set for deduplication (O(n) instead of O(n²))
      const seenNextDayKeys = new Set<string>();
      const uniqueNextDayReports: typeof nextDayReports = [];
      for (const item of nextDayReports) {
        const key = `${item.barcodeId}-${item.warehouseId}`;
        if (!seenNextDayKeys.has(key)) {
          seenNextDayKeys.add(key);
          uniqueNextDayReports.push(item);
        }
      }
      // Clear the Set after use to free memory
      seenNextDayKeys.clear();

      // Create maps efficiently - these will stay in memory for the entire processing
      const nextDayReportsMap = new Map<string, typeof nextDayReports[0]>();
      for (const item of uniqueNextDayReports) {
        const key = `${item.warehouseId}-${item.productId}-${item.barcodeId}`;
        nextDayReportsMap.set(key, item);
      }

      const importWarehousesMap = new Map<string, number>();
      for (const item of importWarehouses) {
        const key = `${item.warehouseId}-${item.productId}-${item.barcodeId}`;
        importWarehousesMap.set(key, item.totalImportQuantity);
      }

      const exportWarehousesMap = new Map<string, number>();
      for (const item of exportWarehouses) {
        const key = `${item.warehouseId}-${item.productId}-${item.barcodeId}`;
        exportWarehousesMap.set(key, item.totalExportQuantity);
      }

      const mapInventoryIds: Record<string, number> = {};
      for (const item of todayReports) {
        const key = `${item.warehouseId}-${item.productId}`;
        mapInventoryIds[key] = item.id;
      }

      // Delete old data first
      await this.prismaWrite.reportServiceWarehouseInventoryBarcode.deleteMany({
        where: {
          inventory: {
            date: startDay
          },
        },
      });

      // Process barcode stocks in batches to avoid memory issues and connection pool exhaustion
      // Use offset-based pagination (simpler and more reliable with groupBy)
      let offset = 0;
      let totalProcessed = 0;
      let totalInserted = 0;
      let hasMore = true;
      let batchNumber = 0;
      const batchDelayMs = 300; // Increased delay between batches to allow connection pool to recover

      this.logger.info(`Starting to process barcode stocks in batches of ${batchSize}`);

      while (hasMore) {
        batchNumber++;

        // Fetch barcode stocks in batches
        // Note: Using offset with groupBy works but may be slower for large offsets
        // For better performance with very large datasets, consider using cursor-based pagination
        this.logger.info(`Fetching batch ${batchNumber} (offset: ${offset})...`);
        const barcodeStocks = await this.prismaRead.kysely
          .selectFrom('warehouseServiceBarcodes as wsb')
          .leftJoin('warehouseServiceBarcodeStocks as wsbs', 'wsbs.barcodeId', 'wsb.id')
          .select([
            'wsb.productId',
            'wsbs.warehouseId',
            'wsb.id as barcodeId',
            'wsb.barcode',
            'wsb.expDate',
            'wsb.lotNumber',
            sql<number>`CAST(SUM(wsbs.quantity) AS INTEGER)`.as('totalQuantity'),
          ])
          .where('wsb.platformId', '=', this.platformId)
          .where('wsbs.warehouseId', 'is not', null)
          .groupBy([
            'wsb.productId',
            'wsbs.warehouseId',
            'wsb.id',
            'wsb.barcode',
            'wsb.expDate',
            'wsb.lotNumber',
          ])
          .orderBy('wsb.id', 'asc')
          .orderBy('wsbs.warehouseId', 'asc')
          .limit(batchSize)
          .offset(offset)
          .execute();

        if (barcodeStocks.length === 0) {
          hasMore = false;
          break;
        }

        // Process current batch - use for loop instead of flatMap for better memory control
        const batchInventories: any[] = [];
        for (const barcodeStock of barcodeStocks) {
          const key = `${barcodeStock.warehouseId}-${barcodeStock.productId}-${barcodeStock.barcodeId}`;
          const endingQuantity = nextDayReportsMap?.get(key)?.beginningQuantity ?? barcodeStock.totalQuantity ?? 0;
          const totalImportQuantity = importWarehousesMap.get(key) ?? 0;
          const totalExportQuantity = exportWarehousesMap.get(key) ?? 0;
          const inventoryId = mapInventoryIds[`${barcodeStock.warehouseId}-${barcodeStock.productId}`];

          if (inventoryId) {
            batchInventories.push({
              platformId: this.platformId,
              barcodeId: barcodeStock.barcodeId,
              barcode: barcodeStock.barcode,
              lotNumber: barcodeStock.lotNumber,
              expDate: barcodeStock.expDate,
              inventoryId,
              endingQuantity,
              beginningQuantity: endingQuantity - totalImportQuantity + totalExportQuantity,
            });
          }
        }

        totalProcessed += barcodeStocks.length;

        // Insert in smaller transactions to reduce connection pool pressure
        if (batchInventories.length > 0) {
          // Process inserts in smaller chunks with delays between them
          const insertChunks = chunkArray(batchInventories, insertBatchSize);
          for (let i = 0; i < insertChunks.length; i++) {
            const insertChunk = insertChunks[i];
            // Use transaction for each chunk to ensure atomicity and reduce connection time
            await this.prismaWrite.$transaction(async (tx) => {
              await tx.reportServiceWarehouseInventoryBarcode.createMany({
                data: insertChunk,
              });
            }, {
              timeout: 30000, // 30 seconds timeout per transaction
            });
            totalInserted += insertChunk.length;

            // Add small delay between insert chunks to allow connection release
            if (i < insertChunks.length - 1) {
              await new Promise(resolve => setTimeout(resolve, 100));
            }
          }
        }

        this.logger.info(`Batch ${batchNumber}: Processed ${barcodeStocks.length} barcode stocks, inserted ${batchInventories.length} records`);

        offset += batchSize;
        hasMore = barcodeStocks.length === batchSize;

        // Add delay between batches to allow connection pool to recover
        // This prevents connection pool exhaustion when processing large datasets
        if (hasMore) {
          await new Promise(resolve => setTimeout(resolve, batchDelayMs));
        }
      }

      // Clear maps to free memory (explicit cleanup helps GC)
      nextDayReportsMap.clear();
      importWarehousesMap.clear();
      exportWarehousesMap.clear();

      this.logger.info(`Total processed: ${totalProcessed} barcode stocks, total inserted: ${totalInserted} records`);

      // Mark job as completed and update cache
      const existingStatus = await this.cacheManager.get<any>(cacheKey);
      if (existingStatus) {
        await this.cacheManager.set(cacheKey, {
          ...existingStatus,
          status: 'completed',
          completedAt: new Date(),
        }, { ttl: 3600 }); // Cache for 1 hour (ttl in seconds)
      }

      // Update last update time after barcode job completes successfully
      // This ensures lastUpdateTime reflects the complete job completion (including barcode processing)
      const lastUpdateCacheKey = `reportWarehouseInventory_lastUpdateTime`;
      await this.cacheManager.set(lastUpdateCacheKey, Date.now(), { ttl: 10 * 365 * 24 * 60 * 60 }); // 10 years in seconds

      this.logger.info(`Barcode job completed for date: ${dateKey}, total processed: ${totalProcessed}`);
    } catch (error) {
      this.logger.error(`Barcode job failed for date: ${dateKey}`, error);
      const existingStatus = await this.cacheManager.get<any>(cacheKey);
      if (existingStatus) {
        await this.cacheManager.set(cacheKey, {
          ...existingStatus,
          status: 'failed',
          error: error.message,
          completedAt: new Date(),
        }, { ttl: 3600 }); // Cache for 1 hour (ttl in seconds)
      }

      // Do NOT update lastUpdateTime on failure - preserve the previous successful update time
      // This ensures lastUpdateTime always shows the last successful completion

      throw error;
    }
  }

  async deleteReportServiceWarehouseInventory() {
    const batchSize = 1000;
    const delayMs = 200;

    try {
      while (true) {
        const result = await this.prismaWrite.$transaction(async (tx) => {
          const records = await tx.reportServiceWarehouseInventory.findMany({
            where: {
              isActive: false,
            },
            select: { id: true },
            take: batchSize,
          });

          if (records.length === 0) return;

          const ids = records.map(r => r.id);

          // Xóa children trước
          await Promise.all([
            tx.reportServiceWarehouseInventoryTransfer.deleteMany({
              where: { inventoryId: { in: ids } }
            }),
            tx.reportServiceWarehouseInventoryBarcode.deleteMany({
              where: { inventoryId: { in: ids } }
            })
          ]);

          // Xóa parent
          return await tx.reportServiceWarehouseInventory.deleteMany({
            where: { id: { in: ids } }
          });
        }, { timeout: 60000 });

        if (!result || result.count === 0) break;

        console.log(`Deleted batch: ${result?.count}`);

        if (delayMs > 0) {
          await new Promise(resolve => setTimeout(resolve, delayMs));
        }
      }
    } catch (error) {
      console.error('Delete failed:', error);
    }
  }
}
