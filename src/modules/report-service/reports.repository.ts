/* eslint-disable no-restricted-syntax */
import {
  AppointmentStatusNames,
  COMMON_CONSTANT, PAYMENT_METHODS, REPORT_TYPES, TITLES,
} from '@n-constants';

import { PrismaReportService } from '@n-database/prisma/prisma-report.service';
import { FilterClinicParams } from '@n-modules/report-service/dto/filter-report-clinic.dto';
import {
  FilterStaffCommissionByOrderParams,
} from '@n-modules/report-service/dto/filter-report-staff-commission-by-order.dto';
import { allRecordsCondition } from '@n-utils';
import { Injectable } from '@nestjs/common';
import {
  AssignedRole,
  CategoryType, OptionType,
  OrderStatus,
  OrderType,
  Prisma,
  VisitMovementStatus,
} from '@prisma/client';
import { sql } from 'kysely';
// import { recipeCommissionRate, recipeCommissionReceivedAmount, recipePurchaseServicePrice } from '@n-modules/report-service/reports.recipe';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { PrismaService } from '@n-database/prisma/prisma.service';
import moment from 'moment-timezone';
import { FilterUsedVIPServiceCustomerParams } from './dto/filter-customers-used-vip-service.dto';
import { FilterReportFirstOrderCommissionsParams } from './dto/filter-first-order-commissions.dto';
import { FilterGeneralPharmacistParams } from './dto/filter-general-pharmacist.dto';
import { FilterNewCustomersDto } from './dto/filter-new-customers.dto';
import { FilterNewLeadsDto } from './dto/filter-new-leads.dto';
import { FilterNewReferCustomersDto } from './dto/filter-new-refer-customers.dto';
import { FilterReportAppointmentsParams } from './dto/filter-report-appointments.dto';
import { FilterReportArrivalParams } from './dto/filter-report-arrival.dto';
import { FilterCheckupParams } from './dto/filter-report-checkup.dto';
import { FilterReportServiceCommissionRevenueConsultantParams } from './dto/filter-report-commission-revenue-consultant';
import { FilterReportCustomerByChannelParams } from './dto/filter-report-customer-by-channel.dto';
import { FilterReportCustomerPerStaffParams } from './dto/filter-report-customer-by-staff.dto';
import { FilterReportKioskStocksParams } from './dto/filter-report-kiosk-stocks.dto';
import { FilterReportKioskParams } from './dto/filter-report-kiosk.dto';
import { FilterReportOrdersByBranchForAssignedStaffParams } from './dto/filter-report-orders-by-branch-for-assigned-staff';
import { FilterReportOutpatientParams } from './dto/filter-report-outpatient.dto';
import { FilterReportPrescriptionParams } from './dto/filter-report-prescription.dto';
import { FilterReportProductRepurchaseReminderParams } from './dto/filter-report-product-repurchase-reminder.dto';
import { FilterOrderReportParams } from './dto/filter-report-revenue-order.dto';
import { FilterReportRevenueByPaymentParams } from './dto/filter-report-revenue-payment.dto';
import { FilterReportRevenueByProductParams } from './dto/filter-report-revenue-product.dto';
import { FilterReportRevenueVariationParams } from './dto/filter-report-revenue-variation.dto';
import { FilterReportServedStaffParams } from './dto/filter-report-served-staff.dto';
import { FilterFindStatsNewReferredCustomersParams } from './dto/filter-stats-new-referred-customers.dto';
import { FilterVipPurchaseGroupParams } from './dto/filter-vip-purchase-group.dto';
import { UpdateServiceUsageDto } from './dto/update-service-usage.dto';
import { ReportRepositoryHelper } from './jobs/reports.repository.helper';
import { FilterSummaryWarehouseInventoryDto } from './dto/filter-summary-warehouse-inventory.dto';
import { FilterCustomerLateArrivalParams } from './dto/filter-customer-late-arrival.dto';

type FindOrdersParams = {
  from: Date;
  to: Date;
  orderType: OrderType;
  statuses: OrderStatus[];
};

@Injectable()
export class ReportsRepository {
  constructor(
    private readonly prismaService: PrismaReportService,
    private readonly prismaWriteService: PrismaService,
    private readonly reportRepositoryHelper: ReportRepositoryHelper,
  ) {
  }

  async findProductIdsByVipServiceTypes(platformId: number, vipServiceTypeIds: number[]): Promise<number[]> {
    if (!vipServiceTypeIds?.length) return [];

    const records = await this.prismaService.reportServiceVipService.findMany({
      where: {
        platformId,
        type: { in: vipServiceTypeIds },
        isActive: true,
      },
      select: {
        productId: true,
      },
    });

    return Array.from(new Set(records.map((record) => record.productId)));
  }

  async getCategories(
    platformId: number,
    { type, ids }: { type?: CategoryType, ids?: number[] },
  ) {
    return this.prismaService.reportServiceCategory.findMany({
      where: {
        ...(type && { categoryType: type }),
        ...(ids?.length && { id: { in: ids } }),
        platformId,
      },
      orderBy: {
        id: 'asc',
      },
    });
  }

  async getCategoryById(
    platformId: number,
    id: number,
  ) {
    return this.prismaService.cateServiceCategory.findFirst({
      where: {
        id,
        platformId,
      },
    });
  }

  async getAutoCompleteOptions(
    platformId: number,
    type: OptionType,
  ) {
    return this.prismaService.customerServiceAutocompleteOption.findMany({
      where: {
        type,
        platformId,
      },
    });
  }

  async getAutoCompleteOptionById(
    platformId: number,
    id: number,
  ) {
    return this.prismaService.customerServiceAutocompleteOption.findFirst({
      where: {
        id,
        platformId,
      },
    });
  }

  async getAutoCompleteOptionByIds(
    platformId: number,
    ids: number[],
  ) {
    return this.prismaService.customerServiceAutocompleteOption.findMany({
      where: {
        id: { in: ids },
        platformId,
      },
    });
  }

  async reportRevenueByOrder(platformId: number, filter: FilterOrderReportParams, limit: number, offset: number) {
    const {
      orderType = 'SO', branchNames, warehouseNames, from, to,
    } = filter;

    const rawResults = await this.prismaService.$transaction(async (tx) => tx.reportServiceRevenueByOrder.findMany({
      where: {
        ...(!!orderType && { orderType }),
        ...(branchNames?.length > 0 && { branchName: { in: branchNames } }),
        ...(warehouseNames?.length > 0 && { warehouseName: { in: warehouseNames } }),
        ...(!!(from || to) && {
          date: {
            ...(from && to && { gte: from, lte: to }),
          },
        }),
      },
      orderBy: { id: 'desc' },
      skip: offset,
      take: limit,
    }), {
      timeout: 20000,
      isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
    });
    return rawResults;
  }

  async getRevenueByOrder(platformId: number, filter: Omit<FilterOrderReportParams, 'orderType'>, limit: number, offset: number) {
    const {
      branchNames, warehouseNames, from, to,
    } = filter;

    const rawResults = await this.prismaService.$transaction(
      async (tx) => tx.reportServiceRevenueByOrder.findMany({
        where: {
          ...(branchNames?.length > 0 && { branchName: { in: branchNames } }),
          ...(warehouseNames?.length > 0 && { warehouseName: { in: warehouseNames } }),
          ...(!!(from || to) && {
            date: {
              ...(from && to && { gte: from, lte: to }),
            },
          }),
        },
        orderBy: { id: 'desc' },
        skip: offset,
        take: limit,
      }),
      {
        timeout: 20000,
        isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
      },
    );

    return rawResults;
  }

  async getRevenueByOrderByCode(platformId: number, filter: Omit<FilterOrderReportParams, 'orderType'>, codes: string[]) {
    const {
      from, to, branchNames, warehouseNames,
    } = filter;

    const rawResults = await this.prismaService.$transaction(async (tx) => tx.reportServiceRevenueByOrder.findMany({
      where: {
        code: { in: codes },
        ...(branchNames?.length > 0 && { branchName: { in: branchNames } }),
        ...(warehouseNames?.length > 0 && { warehouseName: { in: warehouseNames } }),
        ...(!!(from || to) && {
          date: {
            ...(from && to && { gte: from, lte: to }),
          },
        }),
      },
      orderBy: {
        id: 'desc',
      },
    }), {
      timeout: 20000,
      isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
    });
    return rawResults;
  }

  async getRevenueByOrderByReferenceCode(platformId: number, filter: Omit<FilterOrderReportParams, 'orderType'>, referenceCodes: string[]) {
    const {
      from, to, branchNames, warehouseNames,
    } = filter;

    const rawResults = await this.prismaService.$transaction(async (tx) => tx.reportServiceRevenueByOrder.findMany({
      where: {
        referenceCode: { in: referenceCodes },
        ...(branchNames?.length > 0 && { branchName: { in: branchNames } }),
        ...(warehouseNames?.length > 0 && { warehouseName: { in: warehouseNames } }),
        ...(!!(from || to) && {
          date: {
            ...(from && to && { gte: from, lte: to }),
          },
        }),
      },
    }), {
      timeout: 20000,
      isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
    });
    return rawResults;
  }

  async reportRevenueByOrderAll(
    platformId: number,
    filter: FilterOrderReportParams,
  ) {
    const {
      orderType = 'SO', branchNames, warehouseNames, from, to, statuses,
    } = filter;

    return this.prismaService.reportServiceRevenueByOrder.findMany({
      where: {
        platformId,
        ...(!!orderType && { orderType }),
        ...(branchNames?.length > 0 && { branchName: { in: branchNames } }),
        ...(warehouseNames?.length > 0 && { warehouseName: { in: warehouseNames } }),
        ...(!!(from || to) && {
          date: {
            ...(from && to && { gte: from, lte: to }),
          },
        }),
        ...(!!statuses && statuses?.length > 0 && { status: { in: statuses } }),
      },
      orderBy: { id: 'asc' },
    });
  }

  async reportRevenueByOrderAllBothTypes(
    platformId: number,
    filter: Omit<FilterOrderReportParams, 'orderType'>,
  ) {
    const {
      branchNames, warehouseNames, from, to, statuses,
    } = filter;

    return this.prismaService.reportServiceRevenueByOrder.findMany({
      where: {
        platformId,
        ...(branchNames?.length > 0 && { branchName: { in: branchNames } }),
        ...(warehouseNames?.length > 0 && { warehouseName: { in: warehouseNames } }),
        ...(!!(from || to) && {
          date: {
            ...(from && to && { gte: from, lte: to }),
          },
        }),
        ...(!!statuses && statuses?.length > 0 && { status: { in: statuses } }),
      },
      orderBy: { id: 'asc' },
    });
  }

  async reportRevenueByPayment(platformId: number, limit: number, offset: number, filter: FilterReportRevenueByPaymentParams) {
    const { branchIds, from, to } = filter;

    return this.prismaService.$queryRaw<{ date: string; name: string; amount: number }[]>(
      Prisma.sql`SELECT rsrbp.date, csc.name, SUM(rsre.amount) as amount 
      FROM report_service_revenue_by_payments rsrbp
      JOIN report_service_revenue_entries rsre ON rsrbp.id = rsre.report_id
      JOIN category_service_categories csc ON csc.id = rsre.payment_method_id
      WHERE rsrbp.date >= Date(${from}) AND rsrbp.date <= Date(${to})
      AND rsrbp.platform_id = ${platformId}
      ${branchIds && branchIds?.length > 0 ? Prisma.sql`AND rsrbp.branch_id IN (${Prisma.join(branchIds)})` : Prisma.empty}
      GROUP BY rsrbp.date, csc.name
      ORDER BY rsrbp.date ASC
      LIMIT ${limit} OFFSET ${offset}`,
    );
  }

  async reportRevenueByPaymentWithTotal(
    platformId: number,
    filter: FilterReportRevenueByPaymentParams,
  ) {
    const { branchIds, from, to } = filter;

    return this.prismaService.$queryRaw<{
      name: string, total: number, id: number,
    }[]>(Prisma.sql`
    SELECT
      csc.name AS name,
      re.payment_method_id as id,
      SUM(re.amount) AS total
    FROM report_service_revenue_by_payments rp
    JOIN report_service_revenue_entries re ON rp.id = re.report_id
    JOIN category_service_categories csc ON re.payment_method_id = csc.id
    WHERE
      rp.platform_id = ${Prisma.sql`${platformId}`}
      AND rp.date >= DATE(${from})
      AND rp.date <= DATE(${to})
      ${branchIds && branchIds?.length > 0 ? Prisma.sql`AND rp.branch_id IN (${Prisma.join(branchIds)})` : Prisma.empty}
    GROUP BY csc.name, re.payment_method_id
    ORDER BY csc.name ASC;
  `);
  }

  async reportRevenueByProduct(
    platformId: number,
    limit: number,
    offset: number,
    filter: FilterReportRevenueByProductParams,
  ) {
    const {
      branchIds, productCategoryIds, from, to,
    } = filter;

    // Lấy chi nhánh nếu có branchIds
    let branches = [];
    if (branchIds && branchIds?.length > 0) {
      branches = await this.prismaService.cateServiceCategory.findMany({
        where: {
          platformId,
          id: { in: branchIds },
          categoryType: CategoryType.branch,
        },
        select: {
          id: true,
          name: true,
        },
      });
    }

    // Lọc sản phẩm nếu có productCategoryIds
    let products = [];
    if (productCategoryIds && productCategoryIds?.length > 0) {
      const categoryIds = await this.prismaService.productServiceProductCategory.findMany({
        where: {
          platformId,
          id: {
            in: productCategoryIds,
          },
        },
      });

      const allCategoryIds = await this.prismaService.productServiceProductCategory.findMany({
        where: {
          platformId,
          OR: categoryIds.map((one) => ({
            AND: [
              {
                left: {
                  gte: one.left,
                },
                right: {
                  lte: one.right,
                },
              },
            ],
          })),
        },
      });

      products = await this.prismaService.productServiceProduct.findMany({
        where: {
          platformId,
          categoryId: { in: allCategoryIds.map((one) => one.id) }, // Lọc theo categoryId
        },
        select: {
          id: true,
          name: true,
        },
      });
    }

    // Sử dụng các điều kiện đã lọc trong truy vấn groupBy cho báo cáo
    return this.prismaService.reportServiceRevenueByProduct.groupBy({
      by: [
        'productId',
        'productName',
        'sku',
        'uomName',
        'branchName',
        'vatRate',
        'sellingPrice',
      ],
      where: {
        platformId,
        ...(branchIds && branchIds.length > 0 && { branchName: { in: branches.map((branch) => branch.name) } }),
        ...(productCategoryIds && productCategoryIds.length > 0 && { productId: { in: products.map((product) => product.id) } }),
        ...(from && to && {
          date: {
            gte: from,
            lte: to,
          },
        }),
      },
      _sum: {
        totalQuantity: true,
        returnedQuantity: true,
        totalAmount: true,
        finalAmount: true,
        totalDiscount: true,
      },
      orderBy: {
        sku: 'asc',
      },
      skip: offset,
      take: limit,
    });
  }

  async reportRevenueByProductAll(
    platformId: number,
    filter: FilterReportRevenueByProductParams,
  ) {
    const {
      branchIds, productCategoryIds, from, to,
    } = filter;

    // Lấy chi nhánh nếu có branchIds
    let branches = [];
    if (branchIds && branchIds?.length > 0) {
      branches = await this.prismaService.cateServiceCategory.findMany({
        where: {
          platformId,
          id: { in: branchIds },
          categoryType: CategoryType.branch,
        },
        select: {
          id: true,
          name: true,
        },
      });
    }

    // Lọc sản phẩm nếu có productCategoryIds
    let products = [];
    if (productCategoryIds && productCategoryIds?.length > 0) {
      const categoryIds = await this.prismaService.productServiceProductCategory.findMany({
        where: {
          platformId,
          id: {
            in: productCategoryIds,
          },
        },
      });

      const allCategoryIds = await this.prismaService.productServiceProductCategory.findMany({
        where: {
          platformId,
          OR: categoryIds.map((one) => ({
            AND: [
              {
                left: {
                  gte: one.left,
                },
                right: {
                  lte: one.right,
                },
              },
            ],
          })),
        },
      });

      products = await this.prismaService.productServiceProduct.findMany({
        where: {
          platformId,
          categoryId: { in: allCategoryIds.map((one) => one.id) }, // Lọc theo categoryId
        },
        select: {
          id: true,
          name: true,
        },
      });
    }

    // Sử dụng các điều kiện đã lọc trong truy vấn groupBy cho báo cáo
    return this.prismaService.reportServiceRevenueByProduct.aggregate({
      where: {
        platformId,
        ...(branchIds && branchIds.length > 0 && { branchName: { in: branches.map((branch) => branch.name) } }),
        ...(productCategoryIds && productCategoryIds.length > 0 && { productId: { in: products.map((product) => product.id) } }),
        ...(from && to && {
          date: {
            gte: from,
            lte: to,
          },
        }),
      },
      _sum: {
        totalQuantity: true,
        returnedQuantity: true,
        totalAmount: true,
        finalAmount: true,
        totalDiscount: true,
      },
    });
  }

  async reportArrivalTime(platformId: number, filter: FilterReportArrivalParams, {
    date,
    fromDate,
    toDate,
  }: {
    date?: string;
    fromDate?: Date;
    toDate?: Date;
  }) {
    const {
      customerGroupIds,
    } = filter;

    return this.prismaService.reportServiceArrival.groupBy({
      by: ['branchId', 'time'],
      _sum: {
        count: true,
      },
      where: {
        platformId,
        ...(date && { date: new Date(date) }),
        ...(fromDate && toDate && {
          date: {
            gte: fromDate,
            lte: toDate,
          },
        }),
        ...(customerGroupIds?.length && {
          groupId: { in: customerGroupIds },
        }),
      },
    });
  }

  async getEarliestArrivalTime(platformId: number) {
    return this.prismaService.reportServiceArrival.findFirst({
      where: {
        platformId,
      },
      orderBy: {
        date: 'asc',
      },
    });
  }

  async getLatestArrivalTime(platformId: number) {
    return this.prismaService.reportServiceArrival.findFirst({
      where: {
        platformId,
      },
      orderBy: {
        date: 'desc',
      },
    });
  }

  async getOldestMovement(platformId: number) {
    return this.prismaService.clinicServiceVisitMovement.findFirst({
      where: {
        platformId,
      },
      orderBy: {
        createdAt: 'asc',
      },
    });
  }

  async getLatestMovement(platformId: number) {
    return this.prismaService.clinicServiceVisitMovement.findFirst({
      where: {
        platformId,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async countAppointmentByBranchIdGroupByStatus(platformId: number, branchId: number, filter: FilterReportAppointmentsParams) {
    const {
      createdDateFrom, createdDateTo, from, to,
    } = filter;

    return this.prismaService.kysely.selectFrom('scheduleServiceAppointments as appointments')
      .where('appointments.platformId', '=', platformId)
      .where('appointments.branchId', '=', branchId)
      // Filter by createdAt
      .$if(!!createdDateFrom, (qb) => qb.where('appointments.createdAt', '>=', createdDateFrom))
      .$if(!!createdDateTo, (qb) => qb.where('appointments.createdAt', '<=', createdDateTo))
      // Filter by appointmentDate
      .$if(!!from, (qb) => qb.where('appointments.date', '>=', from))
      .$if(!!to, (qb) => qb.where('appointments.date', '<=', to))
      .leftJoin('scheduleServiceCategories as branch', 'branch.id', 'appointments.branchId')
      .leftJoin('scheduleServiceAppointmentStatus as status', 'status.id', 'appointments.statusId')
      .select(({ fn }) => [
        'status.name as statusName',
        fn.count<number>('appointments.id').as('appointmentCount'),
        'branch.name',
      ])
      .groupBy(['appointments.statusId', 'branch.name', 'status.name'])
      .execute();
  }

  async reportCustomerCountPerStaff(platformId: number, staffId: number, filter: FilterReportCustomerPerStaffParams) {
    return this.prismaService.kysely.selectFrom('clinicServiceVisitMovements as movements')
      .leftJoin('clinicServiceQueues as queue', 'queue.id', 'movements.queueId')
      .leftJoin('clinicServiceCategories as branch', 'branch.id', 'queue.branchId')
      .where('movements.platformId', '=', platformId)
      .where('movements.servedStaffId', '=', staffId)
      .$if(!!filter.from, (qb) =>
        qb.where('movements.createdAt', '>=', filter.from))
      .$if(!!filter.to, (qb) => qb.where('movements.createdAt', '<=', filter.to))
      .select(({ fn }) => ['movements.servedStaffId', 'movements.servedStaffName',
        sql<string>`CONCAT(${COMMON_CONSTANT.BRANCH_NAME_PREFIX}, branch.name)`.as('branchName'), fn.count<number>('movements.visitId').as('servedCount')])
      .groupBy(['movements.servedStaffId', 'movements.servedStaffName', 'branch.name'])
      .execute();
  }

  async reportCustomersByContactChannel(platformId: number, filter: FilterReportCustomerByChannelParams) {
    const { createdDateFrom, createdDateTo } = filter;

    const result = await this.prismaService.kysely.selectFrom('customerServiceCustomers as customers')
      .leftJoin('customerServiceAutocompleteOptions as contactChannel', 'contactChannel.id', 'customers.contactChannelId')
      .select([
        'contactChannel.name as contactChannelName',
        sql<number>`SUM(CAST(customers."accumulated_point" AS INTEGER))`.as('totalPoint'),
        sql<number>`COUNT(customers."id")`.as('countTotal'),
        sql<number>`COUNT(CASE WHEN customers."accumulated_point" > 0 THEN customers.id END)`.as('countWithOrders'),
      ])
      .$if(!!createdDateFrom, (qb) =>
        qb.where('customers.createdAt', '>=', createdDateFrom))
      .$if(!!createdDateTo, (qb) => qb.where('customers.createdAt', '<=', createdDateTo))
      .groupBy(['customers.contactChannelId', 'contactChannel.name'])
      .execute();

    return result;
  }

  async findNewCustomers(platformId: number, filter: FilterNewCustomersDto, limit: number, offset: number) {
    const {
      customerGroupId,
      customerTierId,
      contactChannelId,
      companySourceId,
      from,
      to,
    } = filter;

    let customerGroups: string[] = [];

    if (customerGroupId?.length) {
      customerGroups = (await this.getCategories(platformId, { ids: customerGroupId })).map((one) => one.name);
    }

    let customerTiers: string[] = [];

    if (customerTierId?.length) {
      customerTiers = (await this.getCustomerTiers(platformId, customerTierId)).map((one) => one.name);
    }

    let contactChannels: string[] = [];

    if (contactChannelId?.length) {
      contactChannels = (await this.getAutoCompleteOptionByIds(platformId, contactChannelId)).map((one) => one.name);
    }

    let companySources: string[] = [];

    if (companySourceId?.length) {
      companySources = (await this.getAutoCompleteOptionByIds(platformId, companySourceId)).map((one) => one.name);
    }

    return this.prismaService.reportServiceNewCustomer.findMany({
      where: {
        platformId,
        ...(!!customerGroupId?.length && { group: { in: customerGroups } }),
        ...(!!customerTierId?.length && { tier: { in: customerTiers } }),
        ...(!!contactChannelId?.length && { contactChannel: { in: contactChannels } }),
        ...(!!companySourceId?.length && { companySource: { in: companySources } }),
        ...((!!from || !!to) && {
          firstOrderDate: {
            ...(!!from && { gte: from }),
            ...(!!to && { lte: to }),
          },
        }),
      },
      orderBy: { firstOrderDate: 'asc' },
      skip: offset,
      take: limit,
    });
  }

  async findNewReferCustomers(platformId: number, filter: FilterNewReferCustomersDto, limit: number, offset: number) {
    const {
      branchIds,
      from,
      to,
    } = filter;

    let branches: string[] = [];

    if (branchIds?.length) {
      branches = (await this.getCategories(platformId, { ids: branchIds })).map((one) => one.name);
    }

    return this.prismaService.reportServiceNewReferredCustomer.findMany({
      where: {
        platformId,
        ...(!!branches.length && { firstBranchName: { in: branches } }),
        ...(!!(from || to) && {
          firstOrderDate: {
            ...(from && { gte: from }),
            ...(to && { lte: to }),
          },
        }),
      },
      orderBy: { firstOrderDate: 'asc' },
      skip: offset,
      take: limit,
    });
  }

  async findStatsNewReferredCustomers(platformId: number, branchId: number, filter: FilterFindStatsNewReferredCustomersParams) {
    const { from, to } = filter;

    const branch = await this.getCategoryById(platformId, branchId);

    return this.prismaService.kysely.selectFrom('reportServiceNewReferredCustomers as customers')
      .$if(!!from, (qb) => qb.where('customers.firstOrderDate', '>=', from))
      .$if(!!to, (qb) => qb.where('customers.firstOrderDate', '<=', to))
      .$if(!!branchId, (qb) => qb.where('customers.firstBranchName', '=', branch.name))
      .select([
        'customers.firstBranchName',
        sql<number>`COUNT (DISTINCT customers.referrer_customer_id)`.as('countOldCustomers'),
        sql<number>`COUNT (DISTINCT customers.customer_id)`.as('countNewCustomers'),
        sql<number>`SUM (customers.visit_count)`.as('countNewCustomersVisits'),
        sql<number>`SUM (customers.accumulated_point)`.as('totalAmount'),

      ])
      .groupBy(['customers.firstBranchName'])
      .executeTakeFirst();

    // return this.prismaService.kysely
    //   .with('filteredMovements', (db) => db
    //     .selectFrom('clinicServiceVisitMovements as movements')
    //     .leftJoin('clinicServiceVisits as visit', 'visit.id', 'movements.visitId')
    //     .leftJoin('clinicServicePrescriptions as prescription', 'prescription.visitId', 'movements.visitId')
    //     .selectAll('movements')
    //     .select(['visit.customerId as customerId'])
    //     .select([sql<number>`ROW_NUMBER() OVER (PARTITION BY movements.visit_id ORDER BY movements.created_at DESC)`.as('orderOfMovement')])
    //     .select((qb) => [
    //       jsonObjectFrom(
    //         qb.selectFrom('orderServiceOrders as order')
    //           .where('order.referenceCode', '=', sql<string>`prescription.id::text`),
    //       ).as('order'),
    //     ])
    //     .select((qb) => [
    //       jsonObjectFrom(
    //         qb.selectFrom('orderServiceOrders as order')
    //           .whereRef('order.customerId', '=', 'visit.customerId')
    //           .orderBy('order.createdAt desc')
    //           .limit(1),
    //       ).as('firstOrder'),
    //     ]))
    //   .selectFrom('filteredMovements')
    //   .leftJoin('clinicServiceQueues as queue', 'queue.id', 'filteredMovements.queueId')
    //   .leftJoin('clinicServiceCategories as branch', 'branch.id', 'queue.branchId')
    //   .leftJoin('customerServiceCustomers as customer', 'customer.id', 'filteredMovements.customerId')
    //   .where('filteredMovements.platformId', '=', platformId)
    //   .where('filteredMovements.orderOfMovement', '=', 1)
    //   .where('branch.id', '=', branchId)
    //   .$if(!!from, (qb) => qb.where('filteredMovements.createdAt', '>=', from)
    //     .where(sql`CAST(filtered_movements.first_order ->> 'created_at' AS DATE)`, '>=', from))
    //   .$if(!!to, (qb) => qb.where('filteredMovements.createdAt', '<=', to)
    //     .where(sql`CAST(filtered_movements.first_order ->> 'created_at' AS DATE)`, '<=', to))
    //   .select([
    //     sql<number>`COUNT(DISTINCT customer.referrer_customer_id)`.as('countOldCustomers'),
    //     sql<number>`COUNT(DISTINCT customer.id)`.as('countNewCustomers'),
    //     sql<number>`COUNT(DISTINCT filtered_movements.visit_id)`.as('countNewCustomersVisits'),
    //     sql<number>`CONCAT(TO_CHAR(SUM(CAST(filtered_movements.order ->> 'total_amount' AS INT)), 'FM9,999,999,999'), ${` ${COMMON_CONSTANT.PRICE_SUFFIX}`})`.as('totalAmount'),
    //     sql<number>`CONCAT(TO_CHAR(AVG(CAST(filtered_movements.order ->> 'total_amount' AS INT)), 'FM9,999,999,999'), ${` ${COMMON_CONSTANT.PRICE_SUFFIX}`})`.as('avgAmount'),
    //   ])
    //   .groupBy(['branch.id'])
    //   .executeTakeFirst();
  }

  async reportServedStaff(platformId: number, staffId: number, filter: FilterReportServedStaffParams) {
    const { titleIds, branchIds } = filter;

    return this.prismaService.kysely
      .with('movements1', (db) => db
        .selectFrom('clinicServiceVisitMovements as movements')
        .leftJoin('clinicServiceVisits as visit', 'visit.id', 'movements.visitId')
        .selectAll('movements')
        .select([
          'visit.customerId',
          sql<number>`CASE WHEN visit.checkup_count > 1 THEN 1 ELSE 0 END`.as('oldCustomer'),
          sql<number>`CASE WHEN visit.checkup_count <= 1 THEN 1 ELSE 0 END`.as('newCustomer'),
          sql<number>`CASE WHEN CAST(movements.status AS TEXT) = ${VisitMovementStatus.SERVED} THEN 1 ELSE 0 END`.as('successful'),
        ]))
      .with('movements2', (db) => db
        .selectFrom('movements1')
        .leftJoin('clinicServiceQueues as queue', 'queue.id', 'movements1.queueId')
        .leftJoin('clinicServiceCategories as branch', 'branch.id', 'queue.branchId')
        .leftJoin('clinicServiceCategories as title', 'title.id', 'movements1.servedStaffTitleId')
        .leftJoin('customerServiceCustomers as customer', 'customer.id', 'movements1.customerId')
        .where('movements1.platformId', '=', platformId)
        .where('movements1.servedStaffId', '=', staffId)
        .$if(!!titleIds && titleIds?.length > 0, (qb) => qb.where('title.id', 'in', titleIds))
        .$if(!!branchIds && branchIds?.length > 0, (qb) => qb.where('branch.id', 'in', branchIds))
        .select([
          'branch.name as branchName',
          'title.name as titleName',
          sql<number>`SUM(movements1.new_customer)`.as('countNewCustomer'),
          sql<number>`SUM(movements1.old_customer)`.as('countOldCustomer'),
          sql<number>`COUNT(movements1.customer_id)`.as('countCustomer'),
          sql<number>`SUM(movements1.successful)`.as('countSuccess'),
          sql<string>`EXTRACT(EPOCH FROM (SUM(movements1.end - movements1.start)/SUM(movements1.successful)))`.as('averageSeconds'),
        ])
        .groupBy(['movements1.servedStaffId', 'movements1.servedStaffName', 'branch.name', 'title.name']))
      .selectFrom('movements2')
      .selectAll('movements2')
      .select([sql<string>`FLOOR(average_seconds / 60) || 'm' || FLOOR(average_seconds % 60) || 's'`.as('averageTime')])
      .execute();
  }

  async getStaffs(platformId: number, titleIds?: number[]) {
    return this.prismaService.authServiceUser.findMany({
      where: {
        platformId,
        ...(titleIds && {
          userCategories: {
            some: {
              categoryId: { in: titleIds },
            },
          },
        }),
      },
    });
  }

  async getAssignedStaffs(platformId: number, titleIds?: number[]) {
    return this.prismaService.customerServiceStaffAssignment.findMany({
      where: {
        platformId,
        ...(titleIds && {
          staffTitleId: { in: titleIds },
        }),
      },
    });
  }

  async getStaffById(platformId: number, id: number) {
    return this.prismaService.authServiceUser.findFirst({
      where: {
        platformId,
        id,
      },
    });
  }

  async getOldestPayment(platformId: number) {
    return this.prismaService.orderServicePayment.findFirst({
      where: {
        platformId,
      },
      orderBy: {
        createdAt: 'asc',
      },
    });
  }

  async getLatestPayment(platformId: number) {
    return this.prismaService.orderServicePayment.findFirst({
      where: {
        platformId,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async findOldestCustomers(platformId: number) {
    return this.prismaService.customerServiceCustomer.findFirst({
      where: {
        platformId,
      },
      orderBy: {
        createdAt: 'asc',
      },
    });
  }

  async findLatestCustomers(platformId: number) {
    return this.prismaService.clinicServiceVisitMovement.findFirst({
      where: {
        platformId,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async findPrescriptionItems(platformId: number, offset: number, limit: number, filter: FilterReportPrescriptionParams) {
    const { branchIds, from, to } = filter;

    return this.prismaService.reportServiceMedicine.findMany({
      where: {
        platformId,
        ...(!!branchIds && branchIds?.length > 0 && { branchId: { in: branchIds } }),
        ...((!!from || !!to) && {
          date: {
            ...(!!from && { gte: from }),
            ...(!!to && { lte: to }),
          },
        }),
      },
      orderBy: { id: 'asc' },
      skip: offset,
      take: limit,
    });
  }

  async countQuantityOfPrescriptionItems(platformId: number, filter: FilterReportPrescriptionParams) {
    const { branchIds, from, to } = filter;

    return this.prismaService.reportServiceMedicine.aggregate({
      _sum: {
        quantity: true,
      },
      where: {
        platformId,
        ...(!!branchIds && branchIds?.length > 0 && { branchId: { in: branchIds } }),
        ...((!!from || !!to) && {
          date: {
            ...(!!from && { gte: from }),
            ...(!!to && { lte: to }),
          },
        }),
      },
    });
  }

  async reportOutpatient(platformId: number, offset: number, limit: number, filter: FilterReportOutpatientParams) {
    const { from, to, branchIds } = filter;

    return this.prismaService.reportServiceOutpatient.findMany({
      where: {
        platformId,
        ...((!!from || !!to) && {
          date: {
            ...(!!from && { gte: from }),
            ...(!!to && { lte: to }),
          },
        }),
        ...(!!branchIds?.length && {
          branchId: { in: branchIds },
        }),
      },
      orderBy: { id: 'asc' },
      skip: offset,
      take: limit,
    });
  }

  async getOldestFormResponse(platformId: number) {
    return this.prismaService.formServiceFormResponse.findFirst({
      where: {
        platformId,
      },
      orderBy: {
        createdAt: 'asc',
      },
    });
  }

  async getLatestFormResponse(platformId: number) {
    return this.prismaService.formServiceFormResponse.findFirst({
      where: {
        platformId,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async findMedicalExaminationBook(platformId: number, filter: FilterCheckupParams, limit: number, offset: number) {
    const { from, to, branchIds } = filter;

    return this.prismaService.reportServiceMedicalExaminationBook.findMany({
      where: {
        platformId,
        ...(branchIds?.length && {
          branchId: { in: branchIds },
        }),
        ...((!!from || !!to) && {
          date: {
            ...(!!from && { gte: from }),
            ...(!!to && { lte: to }),
          },
        }),
      },
      orderBy: {
        id: 'asc',
      },
      skip: offset,
      take: limit,
    });
  }

  async findOrder(platformId: number, page: number, limit: number, start?: Date, end?: Date) {
    return this.prismaService.orderServiceOrder.findMany({
      where: {
        platformId,
        status: {
          notIn: [OrderStatus.CANCELED, OrderStatus.NEW],
        },
        orderServicePayments: {
          some: {
            ...(!!start && end && {
              createdAt: {
                gte: start,
                lt: end,
              },
            }),
          },
        },
      },
      include: {
        branch: {
          select: {
            name: true,
          },
        },
        warehouse: {
          select: {
            name: true,
          },
        },
        orderServiceItems: {
          include: {
            unitMeasurement: {
              select: {
                name: true,
              },
            },
            barcode: {
              select: {
                barcodeId: true,
              },
            },
          },
        },
        orderServicePayments: {
          include: {
            paymentMethod: {
              select: {
                name: true,
              },
            },
          },
          orderBy: {
            createdAt: 'desc',
          },
        },
      },
      orderBy: { id: 'desc' },
      skip: page * limit,
      take: limit,
    });
  }

  async reportClinicUsagesRawDataUsingPrisma(platformId: number, filter: FilterClinicParams, limit: number, offset: number) {
    const getOrderItems = async (orderIds, productIds) => this.prismaService.orderServiceItem.findMany({
      where: {
        orderId: {
          in: orderIds,
        },
        productId: {
          in: productIds,
        },
      },
      select: {
        orderId: true,
        productId: true,
        sellingPrice: true,
        discountRate: true,
        discountAmount: true,
      },
    });

    // Helper function to retrieve orders using orderIds
    const getOrders = async (orderIds: number[]) => this.prismaService.orderServiceOrder.findMany({
      where: {
        id: {
          in: orderIds,
        },
      },
      select: {
        id: true,
        code: true,
        orderServiceItems: {
          select: {
            productName: true,
            productId: true,
          },
        },
      },
    });

    // Helper function to retrieve products using productIds
    const getProducts = async (productIds: number[]) => this.prismaService.productServiceProduct.findMany({
      where: {
        id: {
          in: productIds,
        },
      },
      select: {
        id: true,
        averageCompletionTime: true,
      },
    });

    // Destructure date filters (from, to)
    const { from, to } = filter;

    // Get basic clinic usage information, including associated visit and product details
    const clinicUsages = await this.prismaService.clinicServiceServiceUsage.findMany({
      where: {
        platformId,
        createdAt: {
          gte: from, // Greater than or equal to start date
          lte: to, // Less than or equal to end date
        },
      },
      select: {
        id: true,
        createdAt: true,
        updatedAt: true,
        createdById: true,
        quantity: true,
        visitId: true,
        product: {
          select: {
            orderId: true,
            productId: true,
            productName: true,
            comboName: true,
            comboId: true,
          },
        },
        visit: {
          select: {
            visitMovements: {
              select: {
                queue: {
                  select: {
                    branch: true,
                  },
                },
              },
            },
            ClinicServiceReview: {
              select: {
                refId: true,
                rating: true,
                note: true,
                branch: {
                  select: {
                    name: true,
                  },
                },
              },
            },
            customerName: true,
            customerId: true,
            productService: {
              select: {
                name: true,
              },
            },
          },
        },
        createdByName: true,
      },
      orderBy: {
        createdAt: 'asc', // Sort by creation date in ascending order
      },
      skip: offset, // Apply pagination offset
      take: limit, // Limit the number of records returned
    });

    // Extract visitId, orderIds, productIds, and userIds for further processing
    const visitIds = clinicUsages.map((usage) => usage?.visitId ?? -1);
    const orderIds = clinicUsages.map((usage) => usage?.product?.orderId ?? -1);
    const productIds = clinicUsages.map((usage) => usage?.product?.productId ?? -1);
    const comboIds = clinicUsages.map((usage) => usage?.product?.comboId ?? -1);
    const userIds = clinicUsages.map((usage) => usage?.createdById ?? -1);

    // Get branch information from the visit movements
    const visitMovements = await this.prismaService.clinicServiceVisitMovement.findMany({
      where: {
        visitId: {
          in: visitIds,
        },
        ...allRecordsCondition,
      },
      select: {
        visitId: true,
        id: true,
        queue: {
          select: {
            branch: {
              select: {
                name: true,
              },
            },
            branchId: true,
          },
        },
      },
    });

    const nurseTitle = await this.prismaService.authServiceCategory.findFirst({
      where: {
        name: TITLES.NURSE,
      },
      select: {
        id: true,
      },
    });

    const nurseTitleId = nurseTitle?.id;

    // Fetch related data (orders, orderItems, products, and user commissions) concurrently
    const [orders, orderItems, products, userHaveCommissions] = await Promise.all([
      getOrders(orderIds),
      getOrderItems(orderIds, [...productIds, ...comboIds]),
      getProducts(productIds),
      this.reportRepositoryHelper.singleQueryGetUserHaveCommissions(productIds, userIds, 2, [nurseTitleId]),
    ]);

    return {
      clinicUsages,
      visitMovements,
      orders,
      orderItems,
      products,
      userHaveCommissions,
    };
  }

  async reportClinicUsage(platformId: number, filter: FilterClinicParams, limit: number, offset: number) {
    const acceptTitles = await this.getAcceptTitlesByReportCode(platformId, REPORT_TYPES.CLINIC_USAGE.code);

    const {
      from, to, staffIds, branchIds, isApproved, search,
    } = filter;

    return this.prismaService.reportServiceClinicUsage.findMany({
      where: {
        ...(isApproved !== undefined && { isApproved }),
        ...((!!from || !!to) && {
          dateCreated: {
            ...(!!from && { gte: from }),
            ...(!!to && { lte: to }),
          },
        }),
        ...(!!staffIds && staffIds?.length > 0 && { createdById: { in: staffIds } }),
        ...(!!branchIds && branchIds?.length > 0 && { branchId: { in: branchIds } }),
        ...(!!search && {
          OR: [
            {
              customerName: { contains: search, mode: 'insensitive' },
            },
            ...(!Number.isNaN(Number(search)) ? [{ customerId: { equals: Number(search) } }] : []),
          ],
        }),
        ...(!!acceptTitles && acceptTitles?.length > 0 && { createdByTitleName: { in: acceptTitles } }),
      },
      orderBy: [
        { dateCreated: 'desc' },
        { customerId: 'desc' },
        { orderCode: 'desc' },
        { productServiceName: 'asc' },
      ],
      skip: offset,
      take: limit,
    });
  }

  async reportStaffClinicUsageByShift(platformId: number, filter: FilterClinicParams, limit: number, offset: number) {
    const acceptTitles = await this.getAcceptTitlesByReportCode(platformId, REPORT_TYPES.CLINIC_USAGE.code);

    const {
      from, to, staffIds, branchIds, search,
    } = filter;

    const reportClinicUsage = await this.prismaService.kysely
      .selectFrom('reportServiceClinicUsages as rscu')
      .select(({ fn }) => [
        'rscu.branchName',
        'rscu.createdById',
        'rscu.createdByName',
        'rscu.branchId',
        'rscu.createdByTitleName',
        sql<string>`TO_CHAR("rscu"."date_created"::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh', 'DD/MM/YYYY')`.as('dateCreated'),
        fn.sum<number>('quantity').as('totalQuantity'),
        fn.sum<number>('timeHours').as('totalTimeHours'),
        fn.sum<number>('averageCompletionTime').as('totalCompletionTime'),
        fn.sum<number>('commissionRate').as('totalCommissionRate'),
        fn.sum<number>('commissionReceived').as('totalCommissionReceived'),
        fn.sum<number>('commission').as('totalCommission'),
        fn.count<number>('id').as('totalRecords'),
        fn.count<number>(sql`DISTINCT customer_id`).as('totalCustomer'),
        fn.count<number>(sql`DISTINCT product_service_combo_name`).as('totalProductServiceComboName'),
      ])
      .where('rscu.isApproved', '=', true)
      .$if(!!from, (qb) => qb.where('rscu.dateCreated', '>=', from))
      .$if(!!to, (qb) => qb.where('rscu.dateCreated', '<=', to))
      .$if(staffIds?.length > 0, (qb) => qb.where('rscu.createdById', 'in', staffIds))
      .$if(branchIds?.length > 0, (qb) => qb.where('rscu.branchId', 'in', branchIds))
      .$if(!!search, (qb) =>
        qb.where((eb) =>
          eb.or([
            eb('rscu.customerName', 'ilike', `%${search}%`),
            ...((!Number.isNaN(Number(search)) && Number(search))
              ? [eb('rscu.customerId', '=', Number(search))]
              : []),
          ])))
      .$if(acceptTitles?.length > 0, (qb) => qb.where('rscu.createdByTitleName', 'in', acceptTitles))
      .groupBy(['rscu.createdById', 'rscu.branchName', 'rscu.createdByName', 'rscu.branchId', 'rscu.createdByTitleName',
        sql<string>`TO_CHAR("rscu"."date_created"::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh', 'DD/MM/YYYY')`])
      .orderBy(sql<string>`TO_CHAR("rscu"."date_created"::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh', 'DD/MM/YYYY')`, 'desc')
      .offset(offset)
      .limit(limit)
      .execute();

    const createdByIds = reportClinicUsage.map((item) => item.createdById);

    const shifts = await this.prismaService.scheduleServiceSchedule.findMany({
      where: {
        ...((!!from || !!to) && {
          createdAt: {
            ...(!!from && { gte: from }),
            ...(!!to && { lte: to }),
          },
        }),
        staffId: {
          in: createdByIds,
        },
      },
      select: {
        branchId: true,
        staffId: true,
        shift: {
          select: {
            id: true,
            start: true,
            end: true,
          },
        },
      },
    });

    return {
      reportClinicUsage,
      shifts,
    };
  }

  async reportStaffClinicUsage(platformId: number, filter: FilterClinicParams, limit: number, offset: number) {
    const acceptTitles = await this.getAcceptTitlesByReportCode(platformId, REPORT_TYPES.CLINIC_USAGE.code);

    const {
      from, to, staffIds, branchIds, search,
    } = filter;

    const reportClinicUsage = await this.prismaService.kysely
      .selectFrom('reportServiceClinicUsages as rscu')
      .select(({ fn }) => [
        'rscu.branchName',
        'rscu.createdById',
        'rscu.createdByName',
        'rscu.branchId',
        'rscu.createdByTitleName',
        fn.sum<number>('quantity').as('totalQuantity'),
        fn.sum<number>('timeHours').as('totalTimeHours'),
        fn.sum<number>('averageCompletionTime').as('totalCompletionTime'),
        fn.sum<number>('commissionRate').as('totalCommissionRate'),
        fn.sum<number>('commissionReceived').as('totalCommissionReceived'),
        fn.sum<number>('commission').as('totalCommission'),
        fn.count<number>('id').as('totalRecords'),
        fn.count<number>(sql`DISTINCT customer_id`).as('totalCustomer'),
        fn.count<number>(sql`DISTINCT product_service_combo_name`).as('totalProductServiceComboName'),
      ])
      .where('rscu.isApproved', '=', true)
      .$if(!!from, (qb) => qb.where('rscu.dateCreated', '>=', from))
      .$if(!!to, (qb) => qb.where('rscu.dateCreated', '<=', to))
      .$if(staffIds?.length > 0, (qb) => qb.where('rscu.createdById', 'in', staffIds))
      .$if(branchIds?.length > 0, (qb) => qb.where('rscu.branchId', 'in', branchIds))
      .$if(!!search, (qb) =>
        qb.where((eb) =>
          eb.or([
            eb('rscu.customerName', 'ilike', `%${search}%`),
            ...((!Number.isNaN(Number(search)) && Number(search))
              ? [eb('rscu.customerId', '=', Number(search))]
              : []),
          ])))
      .$if(acceptTitles?.length > 0, (qb) => qb.where('rscu.createdByTitleName', 'in', acceptTitles))
      .groupBy(['rscu.createdById', 'rscu.branchName', 'rscu.createdByName', 'rscu.branchId', 'rscu.createdByTitleName'])
      .orderBy('rscu.createdByName', 'desc')
      .offset(offset)
      .limit(limit)
      .execute();

    const createdByIds = reportClinicUsage.map((item) => item.createdById);

    const shifts = await this.prismaService.scheduleServiceSchedule.findMany({
      where: {
        ...((!!from || !!to) && {
          createdAt: {
            ...(!!from && { gte: from }),
            ...(!!to && { lte: to }),
          },
        }),
        staffId: {
          in: createdByIds,
        },
      },
      select: {
        branchId: true,
        staffId: true,
        shift: {
          select: {
            id: true,
            start: true,
            end: true,
          },
        },
      },
    });

    return {
      reportClinicUsage,
      shifts,
    };
  }

  async reportStaffCommissionByOrder(platformId: number, filter: FilterStaffCommissionByOrderParams, limit: number, offset: number) {
    const acceptTitles = await this.getAcceptTitlesByReportCode(platformId, REPORT_TYPES.COMMISSION_STAFF_BY_ORDER_GROUP_STAFF.code);

    const {
      from, to, productIds, staffIds, branchIds, search,
    } = filter;

    const rawResults = await this.prismaService.reportServiceStaffOrderCommission.findMany({
      where: {
        ...((!!from || !!to) && {
          dateCreatedAt: {
            ...(!!from && { gte: from }),
            ...(!!to && { lte: to }),
          },
        }),
        ...(productIds?.length > 0 && { productId: { in: productIds } }),
        ...(staffIds?.length > 0 && { createdById: { in: staffIds } }),
        ...(branchIds?.length > 0 ? { branchId: { in: branchIds } } : {}),
        ...(!!search && {
          OR: [
            {
              customerName: { contains: search, mode: 'insensitive' },
            },
            ...(!Number.isNaN(Number(search)) ? [{ customerId: { equals: Number(search) } }] : []),
          ],
        }),
        ...(!!acceptTitles && { createdByTitleName: { in: acceptTitles } }),
      },
      orderBy: [
        { dateCreatedAt: 'desc' },
        { code: 'desc' },
        { commissionReceived: 'desc' },
      ],
      skip: offset,
      take: limit,
    });
    return rawResults;
  }

  async countReportStaffCommissionByOrder(platformId: number, filter: FilterStaffCommissionByOrderParams) {
    const acceptTitles = await this.getAcceptTitlesByReportCode(platformId, REPORT_TYPES.COMMISSION_STAFF_BY_ORDER_GROUP_STAFF.code);

    const {
      from, to, productIds, staffIds, branchIds, search,
    } = filter;

    return this.prismaService.reportServiceStaffOrderCommission.count({
      where: {
        ...((!!from || !!to) && {
          dateCreatedAt: {
            ...(!!from && { gte: from }),
            ...(!!to && { lte: to }),
          },
        }),
        ...(productIds?.length > 0 && { productId: { in: productIds } }),
        ...(staffIds?.length > 0 && { createdById: { in: staffIds } }),
        ...(branchIds?.length > 0 ? { branchId: { in: branchIds } } : {}),
        ...(!!search && {
          OR: [
            {
              customerName: { contains: search, mode: 'insensitive' },
            },
            ...(!Number.isNaN(Number(search)) ? [{ customerId: { equals: Number(search) } }] : []),
          ],
        }),
        ...(!!acceptTitles && { createdByTitleName: { in: acceptTitles } }),
      },
    });
  }

  async reportStaffCommissionByOrderGroupStaff(platformId: number, filter: FilterStaffCommissionByOrderParams, limit: number, offset: number) {
    const acceptTitles = await this.getAcceptTitlesByReportCode(platformId, REPORT_TYPES.COMMISSION_STAFF_BY_ORDER_GROUP_STAFF.code);

    const {
      from, to, productIds, staffIds, branchIds,
    } = filter;

    return this.prismaService.kysely
      .selectFrom('reportServiceStaffOrderCommissions as c')
      .select([
        sql<string>`created_by_id`.as('createdById'),
        'createdByName',
        'createdByTitleName',
        'branchName',
        sql<number>`SUM(CASE WHEN c.order_type = 'SO' THEN c.commission_received ELSE 0 END)`.as('totalCommissionSO'),
        sql<number>`SUM(CASE WHEN c.order_type = 'SOR' THEN c.commission_received ELSE 0 END)`.as('totalCommissionSOR'),
        sql<number>`SUM(CASE WHEN c.order_type = 'SO' THEN c.commission_received ELSE 0 END) + SUM(CASE WHEN c.order_type = 'SOR' THEN c.commission_received ELSE 0 END)`.as('totalCommissionReceived'),
      ])
      .where('c.isActive', '=', true)
      .$if(!!from, (qb) => qb.where('c.dateCreatedAt', '>=', from))
      .$if(!!to, (qb) => qb.where('c.dateCreatedAt', '<=', to))
      .$if(productIds && productIds.length > 0, (qb) => qb.where('c.productId', 'in', productIds))
      .$if(staffIds && staffIds.length > 0, (qb) => qb.where('c.createdById', 'in', staffIds))
      .$if(acceptTitles && acceptTitles.length > 0, (qb) => qb.where('c.createdByTitleName', 'in', acceptTitles))
      .$if(branchIds && branchIds.length > 0, (qb) => qb.where('c.branchId', 'in', branchIds))
      .groupBy(['c.createdById', 'c.createdByName', 'c.createdByTitleName', 'c.branchName'])
      .limit(limit)
      .offset(offset)
      .execute();
  }

  findFirstOrderCommissions(filter: FilterReportFirstOrderCommissionsParams) {
    const {
      platformId, from, to, titleIds, staffIds, search, offset, limit,
    } = filter;

    return this.prismaService.kysely
      .selectFrom('reportServiceFirstOrderCommissions as commissions')
      .selectAll()
      .where('commissions.platformId', '=', platformId)
      .$if(!!from, (qb) => qb.where('commissions.orderPaidAt', '>=', from))
      .$if(!!to, (qb) => qb.where('commissions.orderPaidAt', '<', to))
      .$if(titleIds?.length > 0, (qb) => qb.where('commissions.creatorTitleIdOfCustomer', 'in', titleIds))
      .$if(staffIds?.length > 0, (qb) => qb.where('commissions.creatorIdOfCustomer', 'in', staffIds))
      .$if(!!search, (qb) =>
        qb.where((eb) =>
          eb.or([
            eb('commissions.customerName', 'ilike', `%${search}%`),
            ...((!Number.isNaN(Number(search)) && Number(search))
              ? [eb('commissions.customerId', '=', Number(search))]
              : []),
          ])))
      .orderBy('commissions.orderPaidAt', 'desc')
      .offset(offset)
      .limit(limit)
      .execute();
  }

  async reportStaffCommissionByOrderGroupProduct(platformId: number, filter: FilterStaffCommissionByOrderParams, limit: number, offset: number) {
    const {
      from, to, productIds, staffIds, branchIds, search,
    } = filter;

    const acceptTitles = await this.getAcceptTitlesByReportCode(platformId, REPORT_TYPES.COMMISSION_STAFF_BY_ORDER_GROUP_PRODUCT.code);

    return this.prismaService.reportServiceStaffOrderCommission.groupBy({
      by: ['productId', 'productName', 'uomName', 'createdById', 'createdByName', 'createdByTitleName', 'branchName', 'commissionRate', 'price'],
      orderBy: [
        { createdById: 'desc' },
        { productId: 'desc' },
      ],
      where: {
        ...((!!from || !!to) && {
          dateCreatedAt: {
            ...(!!from && { gte: from }),
            ...(!!to && { lte: to }),
          },
        }),
        ...(productIds?.length > 0 && { productId: { in: productIds } }),
        ...(staffIds?.length > 0 && { createdById: { in: staffIds } }),
        ...(!!acceptTitles && { createdByTitleName: { in: acceptTitles } }),
        ...(branchIds?.length > 0 && { branchId: { in: branchIds } }),
        ...(!!search && {
          OR: [
            {
              customerName: { contains: search, mode: 'insensitive' },
            },
            ...(!Number.isNaN(Number(search)) ? [{ customerId: { equals: Number(search) } }] : []),
          ],
        }),
      },
      _sum: {
        commissionReceived: true,
        commissionCash: true,
        quantity: true,
      },
      skip: offset,
      take: limit,
    });
  }

  async reportStaffCommissionByOrderRawDataUsingPrisma(platformId: number, filter: FilterStaffCommissionByOrderParams, limit: number, offset: number) {
    const { from, to } = filter;
    // first get all payment to get all orderId have payment

    const orderPayments = await this.prismaService.orderServicePayment.groupBy({
      by: ['orderId'], // Keep 'orderId' for grouping
      where: {
        ...((!!from || !!to) && {
          createdAt: {
            ...(!!from && { gte: from }),
            ...(!!to && { lte: to }),
          },
        }),
      },
      _max: {
        createdAt: true, // Get the latest createdAt for each group
      },
      orderBy: {
        orderId: 'asc', // Add an orderBy clause
      },
      skip: offset,
      take: limit,
    });

    // get only orderId from payment
    const orderIds = orderPayments.map((payment) => payment.orderId);
    // main report flow. Start at order items then to all of relations to get report data
    const orderItems = await this.prismaService.orderServiceItem.findMany({
      where: {
        ...((!!from || !!to) && {
          createdAt: {
            ...(!!from && { gte: from }),
            ...(!!to && { lte: to }),
          },
        }),
        orderId: {
          in: orderIds,
        },
      },
      select: {
        sku: true,
        createdAt: true,
        productName: true,
        uomId: true,
        sellingPrice: true,
        discountRate: true,
        discountAmount: true,
        quantity: true,
        orderId: true,
        productId: true,
        order: {
          select: {
            code: true,
            referenceCode: true,
            creatorId: true,
            orderType: true,
            branch: {
              select: {
                name: true,
              },
            },
            customerId: true,
            customerName: true,
            orderServicePayments: {
              select: {
                createdAt: true,
              },
            },
          },
        },
      },
    });

    // Get ref codes
    const refCodes = orderItems.map((orderItem) => orderItem.order.referenceCode).filter((code) => !!code);
    // const SKUs = orderItems.map((orderItem) => orderItem.sku).filter((sku) => !!sku);
    const uomIds = orderItems.map((orderItem) => orderItem.uomId).filter((id) => !!id);
    const productIds = orderItems.map((orderItem) => orderItem.productId).filter((id) => !!id);

    const [clinicPrescriptions, uoms] = await Promise.all([
      this.reportRepositoryHelper.singleQueryGetClinicServicePrescriptions(refCodes), // The product code have to include in Prescriptions products (MOST requirement from BA)
      this.reportRepositoryHelper.singleQueryGetUoms(uomIds), // Get uom data from id
    ]);

    const userIds = clinicPrescriptions.map((clinicPrescription) => clinicPrescription.createdById);
    const [userHaveCommissions, userTitles] = await Promise.all([
      this.reportRepositoryHelper.singleQueryGetUserHaveCommissions(productIds, userIds, 1), // Get commission of all doctor with type = 1 ( for order only )
      this.reportRepositoryHelper.singleQueryGetUserTitleOnAuthServiceUsersOnCategories(userIds), // Get commission of all doctor with type = 1 ( for order only )
    ]);

    // clean orderItems not have sku valid on clinic_service_prescription_items and not have refCode from clinic_service_prescriptions (MOST requirement from BA)
    const cleanedOrderItems = orderItems.filter((orderItem) =>
    (clinicPrescriptions.find((clinicPrescription) => clinicPrescription?.createdById && clinicPrescription?.code === orderItem?.order?.referenceCode
      && clinicPrescription?.items.find((item) => item.sku === orderItem.sku)) ||
      orderItem.order.orderType === OrderType.SOR));
    return {
      orderPayments,
      cleanedOrderItems,
      clinicPrescriptions,
      userHaveCommissions,
      userTitles,
      uoms,
    };
  }

  async reportKioskVietNewCustomers(platformId: number, limit: number, offset: number, filter: FilterReportKioskParams) {
    const { branchIds, from, to } = filter;

    return this.prismaService.reportServiceKioskVietNewCustomer.findMany({
      where: {
        platformId,
        ...(!!branchIds?.length && { branchId: { in: branchIds } }),
        ...((!!from || !!to) && {
          date: {
            ...(!!from && { gte: from }),
            ...(!!to && { lte: to }),
          },
        }),
      },
      skip: offset,
      take: limit,
    });
  }

  async reportKioskVietExport(platformId: number, limit: number, offset: number, filter: FilterReportKioskParams) {
    const { branchIds, from, to } = filter;

    return this.prismaService.reportServiceKioskVietExport.findMany({
      where: {
        platformId,
        ...(!!branchIds?.length && { branchId: { in: branchIds } }),
        ...((!!from || !!to) && {
          orderPaidAt: {
            ...(!!from && { gte: from }),
            ...(!!to && { lte: to }),
          },
        }),
      },
      skip: offset,
      take: limit,
    });
  }

  async reportKioskVietStocks(platformId: number, limit: number, offset: number, filter: FilterReportKioskStocksParams) {
    const { warehouseId } = filter;

    return this.prismaService.reportServiceKioskVietStock.findMany({
      where: {
        platformId,
        totalAmount: {
          path: [warehouseId.toString()],
          not: 0,
        },
      },
      skip: offset,
      take: limit,
    });
  }

  async reportMisa(
    platformId: number,
    limit: number,
    offset: number,
    filter: FilterReportKioskParams,
    referenceCodeCondition?: { mode: Prisma.QueryMode; startsWith?: string; not?: { startsWith?: string } },
  ) {
    const { branchIds, from, to } = filter;

    return this.prismaService.reportServiceMisa.findMany({
      where: {
        platformId,
        ...(!!branchIds?.length && { branchId: { in: branchIds } }),
        ...((!!from || !!to) && {
          orderPaidAt: {
            ...(!!from && { gte: from }),
            ...(!!to && { lte: to }),
          },
        }),
        ...(referenceCodeCondition && { referenceCode: referenceCodeCondition }),
        isActive: true,
      },
      skip: offset,
      take: limit,
    });
  }

  async reportCommissionRevenueConsultant(
    platformId: number,
    filter: FilterReportServiceCommissionRevenueConsultantParams,
    limit: number,
    offset: number,
  ) {
    const rawResults = await this.prismaService.$transaction(async (tx) => tx.reportServiceCommissionRevenueConsultant.findMany({
      where: {
        platformId,
        consultorId: { not: 0 },
        paymentDate: {
          gte: filter.from,
          lte: filter.to,
        },
        commissionAmount: { not: 0 },
        ...(filter.type && { type: filter.type }),
        ...(filter.staffIds?.length > 0 && { consultorId: { in: filter.staffIds } }),
        ...(!!filter.search && {
          OR: [
            {
              customerName: { contains: filter.search, mode: 'insensitive' },
            },
            ...(!Number.isNaN(Number(filter.search)) ? [{ customerId: { equals: Number(filter.search) } }] : []),
          ],
        }),
        ...(filter.consultorTitleIds?.length > 0 && { consultorTitleId: { in: filter.consultorTitleIds } }),
      },
      orderBy: [
        { paymentDate: 'desc' },
        { orderCode: 'desc' },
      ],
      skip: offset,
      take: limit,
    }), {
      isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
    });

    return rawResults.map((item) => ({
      ...item,
      paymentDate: moment(item.paymentDate).tz(TIMEZONE_VN).format('DD/MM/YYYY'),
    }));
  }

  async sumReportCommissionRevenueConsultant(
    platformId: number,
    filter: FilterReportServiceCommissionRevenueConsultantParams,
  ) {
    return this.prismaService.reportServiceCommissionRevenueConsultant.aggregate({
      where: {
        platformId,
        consultorId: { not: 0 },
        paymentDate: {
          gte: filter.from,
          lte: filter.to,
        },
        commissionAmount: { not: 0 },
        ...(filter.type && { type: filter.type }),
        ...(filter.staffIds?.length > 0 && { consultorId: { in: filter.staffIds } }),
        ...(!!filter.search && {
          OR: [
            {
              customerName: { contains: filter.search, mode: 'insensitive' },
            },
            ...(!Number.isNaN(Number(filter.search)) ? [{ customerId: { equals: Number(filter.search) } }] : []),
          ],
        }),
        ...(filter.consultorTitleIds?.length > 0 && { consultorTitleId: { in: filter.consultorTitleIds } }),
      },
      _sum: {
        commissionAmount: true,
        totalUnitCommission: true,
      },
    });
  }

  async getOrders(
    platformId: number,
    {
      from, to, orderType, statuses,
    }: FindOrdersParams,
    limit: number,
    offset: number,
  ) {
    return this.prismaService.orderServiceOrder.findMany({
      where: {
        platformId,
        createdAt: {
          gte: from,
          lte: to,
        },
        orderType,
        status: { in: statuses },
        orderServicePayments: { some: {} },
      },
      select: {
        id: true,
        orderType: true,
        code: true,
        referenceCode: true,
        customerId: true,
        customerName: true,
        cashierId: true,
        cashierName: true,
        creatorId: true,
        creatorName: true,
        orderServicePayments: {
          select: {
            createdAt: true,
          },
        },
        orderServiceItems: {
          select: {
            productId: true,
            productName: true,
            quantity: true,
            sellingPrice: true,
            discountRate: true,
            discountAmount: true,
            consultorId: true,
            consultorName: true,
          },
        },
      },
      orderBy: { createdAt: 'asc' },
      skip: offset,
      take: limit,
    });
  }

  async getReportType(platformId: number, codeReport: string) {
    return this.prismaService.reportServiceReportType.findFirst({
      where: {
        platformId,
        code: codeReport,
      },
      select: {
        reportServiceCommissionTitle: {
          select: {
            titleId: true,
          },
        },
      },
    });
  }

  async reportVipPurchaseGroup(platformId: number, type: string, filter: FilterVipPurchaseGroupParams, offset: number, limit: number) {
    return this.prismaService.reportServiceVipPurchaseGroup.findMany({
      where: {
        platformId,
        reportType: {
          code: type,
        },
        ...(!!filter.from && { paymentDate: { gte: filter.from } }),
        ...(!!filter.to && { paymentDate: { lte: filter.to } }),
        ...(!!filter.from && !!filter.to && { paymentDate: { lte: filter.to, gte: filter.from } }),
        ...(!!filter.branchIds?.length && { branchId: { in: filter.branchIds } }),
        ...(!!filter.search && {
          OR: [
            {
              customerName: { contains: filter.search, mode: 'insensitive' },
            },
            ...(!Number.isNaN(Number(filter.search)) ? [{ customerId: { equals: Number(filter.search) } }] : []),
          ],
        }),
        ...((!!filter.titleIds?.length || !!filter.staffIds?.length) && {
          assignedStaffs: {
            some: {
              ...(!!filter.titleIds?.length && { titleId: { in: filter.titleIds } }),
              ...(!!filter.staffIds?.length && { staffId: { in: filter.staffIds } }),
              role: AssignedRole.VIP_CONSULTANT,
            },
          },
        }),
        commissionDetails: {
          some: {
            rewarded: true,
          },
        },
      },
      include: {
        commissionDetails: {
          where: {
            rewarded: true,
          },
          include: {
            vipServiceType: true,
          },
        },
        assignedStaffs: true,
      },
      take: limit,
      skip: offset,
      orderBy: { paymentDate: 'desc' },
    });
  }

  async findCustomerWithAssignedStaffById(platformId: number, customerId: number) {
    return this.prismaService.customerServiceCustomer.findFirst({
      where: {
        platformId,
        id: customerId,
      },
      include: {
        staffAssignments: {
          include: {
            title: true,
          },
        },
      },
    });
  }

  async findCommissionTitleByReportCode(platformId: number, code: string) {
    return this.prismaService.reportServiceCommissionTitle.findMany({
      where: {
        platformId,
        report: {
          platformId,
          code,
        },
      },
    });
  }

  async getStaffByTitleName(platformId: number, titleNames: string[]) {
    return this.prismaService.authServiceUser.findMany({
      where: {
        platformId,
        userCategories: {
          some: {
            category: {
              is: {
                OR: titleNames.map((title) => ({
                  name: {
                    contains: title,
                    mode: 'insensitive',
                  },
                })),
                isActive: true,
              },
            },
          },
        },
      },
      select: {
        id: true,
      },
    });
  }

  async findReportGeneralPharmacist(
    platformId: number,
    filter: FilterGeneralPharmacistParams,
    offset: number,
    limit: number,
  ) {
    const {
      branchIds, titleIds, staffIds, search, from, to,
    } = filter;

    return this.prismaService.kysely
      .with('staffCounts', (eb) => eb.selectFrom('reportServiceVipPurchaseGroups as secondOrder')
        .leftJoin('reportServiceAssignedStaffs as assignedStaff', 'secondOrder.id', 'assignedStaff.purchaseGroupId')
        .select([
          'secondOrder.id',
          sql<number>`count(assigned_staff.id) filter (where assigned_staff.role::TEXT = 'VIP_CONSULTANT')`.as('vipConsultantCount'),
        ])
        .$if(!!from, (qb) => qb.where('secondOrder.paymentDate', '>=', from))
        .$if(!!to, (qb) => qb.where('secondOrder.paymentDate', '<=', to))
        .groupBy('secondOrder.id'))
      .with('bonusCalculations', (sub) =>
        sub.selectFrom('authServiceUsers as staffs')
          .leftJoin('reportServiceAssignedStaffs as assignedStaff', (join) =>
            join.onRef('assignedStaff.staffId', '=', 'staffs.id')
              .on(sql<string>`assigned_staff.role::TEXT`, '=', 'VIP_CONSULTANT'))
          .innerJoin('reportServiceVipPurchaseGroups as secondOrder', 'secondOrder.id', 'assignedStaff.purchaseGroupId')
          .leftJoin('staffCounts', 'staffCounts.id', 'secondOrder.id')
          .leftJoin('reportServiceReportTypes as reportType', 'reportType.id', 'secondOrder.reportTypeId')
          .$if(!!from, (qb) => qb.where('secondOrder.paymentDate', '>=', from))
          .$if(!!to, (qb) => qb.where('secondOrder.paymentDate', '<=', to))
          .$if(branchIds && branchIds?.length > 0, (qb) => qb.where('secondOrder.branchId', 'in', branchIds))
          .$if(!!search, (qb) =>
            qb.where((eb) =>
              eb.or([
                eb('secondOrder.customerName', 'ilike', `%${search}%`),
                ...((!Number.isNaN(Number(search)) && Number(search))
                  ? [eb('secondOrder.customerId', '=', Number(search))]
                  : []),
              ])))
          .$if(titleIds && titleIds?.length > 0, (qb) => qb.where('assignedStaff.titleId', 'in', titleIds))
          .select([
            'staffs.id',
            sql<number>`
              CASE 
                  WHEN report_type.code = 'REPORT_TYPE_3' AND staff_counts.vip_consultant_count > 0 
                      THEN ROUND(SUM(second_order.bonus_amount), 0)
                  ELSE 0 
              END`.as('bonusType3'),
            sql<number>`
              CASE 
                  WHEN report_type.code = 'REPORT_TYPE_4' AND staff_counts.vip_consultant_count > 0 
                      THEN ROUND(SUM(second_order.bonus_amount), 0)
                  ELSE 0 
              END`.as('bonusType4'),
          ])
          .groupBy(['staffs.id', 'reportType.code', 'staffCounts.vipConsultantCount']))
      .with('bonusCommissions', (eb) =>
        eb.selectFrom('bonusCalculations as bonus')
          .select(({ fn }) => [
            'bonus.id',
            fn.sum<number>('bonus.bonusType3').as('bonusType3'),
            fn.sum<number>('bonus.bonusType4').as('bonusType4'),
          ])
          .groupBy('bonus.id'))
      .with('firstOrder', (cte) =>
        cte.selectFrom('reportServiceFirstOrderCommissions as order')
          .selectAll('order')
          // .where((eb) =>
          //   eb('order.vipServiceTypeName', '=', 'VIP_SERVICE_TYPE_1').or('order.vipServiceTypeName', 'is', null))
          .$if(!!from, (qb) => qb.where('order.orderPaidAt', '>=', from))
          .$if(!!to, (qb) => qb.where('order.orderPaidAt', '<=', to))
          .$if(!!search, (qb) =>
            qb.where((eb) =>
              eb.or([
                eb('order.customerName', 'ilike', `%${search}%`),
                ...((!Number.isNaN(Number(search)) && Number(search))
                  ? [eb('order.customerId', '=', Number(search))]
                  : []),
              ])))
          .$if(staffIds && staffIds?.length > 0, (sub) => sub.where('order.creatorIdOfCustomer', 'in', staffIds))
          .$if(titleIds && titleIds?.length > 0, (sub) => sub.where('order.creatorTitleIdOfCustomer', 'in', titleIds)))
      .with('revenueConsultants', (cte) =>
        cte.selectFrom('reportServiceCommissionRevenueConsultants as order')
          // .where(sql`CAST("order".type as text)`, '=', 'NURSE')
          .where('order.consultorId', '!=', 0)
          .where('order.commissionAmount', '!=', 0)
          .$if(!!from, (qb) => qb.where('order.paymentDate', '>=', from))
          .$if(!!to, (qb) => qb.where('order.paymentDate', '<=', to))
          .$if(titleIds && titleIds?.length > 0, (qb) => qb.where('order.consultorTitleId', 'in', titleIds))
          .$if(staffIds && staffIds?.length > 0, (sub) => sub.where('order.consultorId', 'in', staffIds))
          .$if(!!search, (qb) =>
            qb.where((eb) =>
              eb.or([
                eb('order.customerName', 'ilike', `%${search}%`),
                ...((!Number.isNaN(Number(search)) && Number(search))
                  ? [eb('order.customerId', '=', Number(search))]
                  : []),
              ])))
          .select([
            'order.consultorId',
            sql<number>`COALESCE(SUM(commission_amount), 0)`.as('commissionAmount'),
          ])
          .groupBy('order.consultorId'))
      .selectFrom('authServiceUsers as staffs')
      .innerJoin('authServicesUsersCategories as userCategorieBranch', 'staffs.id', 'userCategorieBranch.userId')
      .innerJoin('authServiceCategories as branch', (join) =>
        join
          .onRef('branch.id', '=', 'userCategorieBranch.categoryId')
          .on(sql<string>`branch.category_type::TEXT`, '=', CategoryType.branch))

      // Loại 1
      .leftJoin('firstOrder', 'staffs.id', 'firstOrder.creatorIdOfCustomer')

      // Loại 3, 4
      .leftJoin('revenueConsultants', 'revenueConsultants.consultorId', 'staffs.id')
      .leftJoin('bonusCommissions', 'bonusCommissions.id', 'staffs.id')

      .where('staffs.platformId', '=', platformId)
      .$if(staffIds && staffIds?.length > 0, (qb) => qb.where('staffs.id', 'in', staffIds))
      .$if(
        titleIds && titleIds?.length > 0,
        (qb) => qb.innerJoin('authServicesUsersCategories as userCategorieTitle', 'staffs.id', 'userCategorieTitle.userId')
          .where('userCategorieTitle.categoryId', 'in', titleIds),
      )
      .$if(branchIds && branchIds?.length > 0, (qb) => qb.where('userCategorieBranch.categoryId', 'in', branchIds))
      .select([
        sql<string>`staffs.id`.as('id'),
        'staffs.name',
        'branch.name as branchName',
        sql<number>`COALESCE(COUNT(first_order.order_id), 0)`.as('countFirstOrder'),
        sql<number>`COALESCE(SUM(first_order.total_commission_amount), 0)::TEXT`.as('totalBonusType1'),
        sql<number>`COALESCE(revenue_consultants.commission_amount, 0)::TEXT`.as('totalSalesBonus'),
        sql<number>`COALESCE(bonus_commissions.bonus_type3, 0)::TEXT`.as('totalBonusType3'),
        sql<number>`COALESCE(bonus_commissions.bonus_type4, 0)::TEXT`.as('totalBonusType4'),
        sql<number>`
        (COALESCE(SUM(first_order.total_commission_amount), 0) 
          + COALESCE(revenue_consultants.commission_amount, 0) 
          + COALESCE(bonus_commissions.bonus_type3, 0)
          + COALESCE(bonus_commissions.bonus_type4, 0))::TEXT`
          .as('totalBonus'),
      ])
      .distinctOn('staffs.id')
      .groupBy(['staffs.id', 'staffs.name', 'branch.name', 'revenueConsultants.commissionAmount', 'bonusCommissions.bonusType3', 'bonusCommissions.bonusType4'])
      .orderBy(['staffs.id asc', 'staffs.name asc'])
      .offset(offset)
      .limit(limit)
      .execute();
  }

  async findReportGeneralSale(
    platformId: number,
    filter: FilterGeneralPharmacistParams,
    offset: number,
    limit: number,
  ) {
    const {
      branchIds, titleIds, staffIds, search, from, to,
    } = filter;

    return this.prismaService.kysely
      .with('staffCounts', (eb) => eb.selectFrom('reportServiceVipPurchaseGroups as secondOrder')
        .leftJoin('reportServiceAssignedStaffs as assignedStaff', 'secondOrder.id', 'assignedStaff.purchaseGroupId')
        .select([
          'secondOrder.id',
          sql<number>`count(assigned_staff.id) filter (where assigned_staff.role::TEXT = 'VIP_CONSULTANT')`.as('vipConsultantCount'),
        ])
        .$if(!!from, (qb) => qb.where('secondOrder.paymentDate', '>=', from))
        .$if(!!to, (qb) => qb.where('secondOrder.paymentDate', '<=', to))
        .groupBy('secondOrder.id'))
      .with('bonusCalculations', (sub) =>
        sub.selectFrom('authServiceUsers as staffs')
          .leftJoin('reportServiceAssignedStaffs as assignedStaff', (join) =>
            join.onRef('assignedStaff.staffId', '=', 'staffs.id')
              .on(sql<string>`assigned_staff.role::TEXT`, '=', 'VIP_CONSULTANT'))
          .innerJoin('reportServiceVipPurchaseGroups as secondOrder', 'secondOrder.id', 'assignedStaff.purchaseGroupId')
          .leftJoin('staffCounts', 'staffCounts.id', 'secondOrder.id')
          .leftJoin('reportServiceReportTypes as reportType', 'reportType.id', 'secondOrder.reportTypeId')
          .$if(!!from, (qb) => qb.where('secondOrder.paymentDate', '>=', from))
          .$if(!!to, (qb) => qb.where('secondOrder.paymentDate', '<=', to))
          .$if(titleIds && titleIds?.length > 0, (qb) => qb.where('assignedStaff.titleId', 'in', titleIds))
          .$if(branchIds && branchIds?.length > 0, (qb) => qb.where('secondOrder.branchId', 'in', branchIds))
          .$if(!!search, (qb) =>
            qb.where((eb) =>
              eb.or([
                eb('secondOrder.customerName', 'ilike', `%${search}%`),
                ...((!Number.isNaN(Number(search)) && Number(search))
                  ? [eb('secondOrder.customerId', '=', Number(search))]
                  : []),
              ])))
          .select([
            'staffs.id',
            sql<number>`
              CASE 
                  WHEN report_type.code = 'REPORT_TYPE_3' AND staff_counts.vip_consultant_count > 0 
                      THEN ROUND(SUM(second_order.bonus_amount), 0)
                  ELSE 0 
              END`.as('bonusType3'),
            sql<number>`
              CASE 
                  WHEN report_type.code = 'REPORT_TYPE_4' AND staff_counts.vip_consultant_count > 0 
                      THEN ROUND(SUM(second_order.bonus_amount), 0)
                  ELSE 0 
              END`.as('bonusType4'),
          ])
          .groupBy(['staffs.id', 'reportType.code', 'staffCounts.vipConsultantCount']))
      .with('bonusCommissions', (eb) =>
        eb.selectFrom('bonusCalculations as bonus')
          .select(({ fn }) => [
            'bonus.id',
            fn.sum<number>('bonus.bonusType3').as('bonusType3'),
            fn.sum<number>('bonus.bonusType4').as('bonusType4'),
          ])
          .groupBy('bonus.id'))
      .with('firstOrder', (cte) =>
        cte.selectFrom('reportServiceFirstOrderCommissions as order')
          // .where((eb) =>
          //   eb('order.vipServiceTypeName', '=', 'VIP_SERVICE_TYPE_1').or('order.vipServiceTypeName', 'is', null))
          .$if(!!from, (qb) => qb.where('order.orderPaidAt', '>=', from))
          .$if(!!to, (qb) => qb.where('order.orderPaidAt', '<=', to))
          .$if(titleIds && titleIds?.length > 0, (sub) => sub.where('order.creatorTitleIdOfCustomer', 'in', titleIds))
          .$if(staffIds && staffIds?.length > 0, (sub) => sub.where('order.creatorIdOfCustomer', 'in', staffIds))
          .$if(!!search, (qb) =>
            qb.where((eb) =>
              eb.or([
                eb('order.customerName', 'ilike', `%${search}%`),
                ...((!Number.isNaN(Number(search)) && Number(search))
                  ? [eb('order.customerId', '=', Number(search))]
                  : []),
              ])))
          .selectAll('order'))
      .with('revenueConsultants', (sub) =>
        sub.selectFrom('reportServiceCommissionRevenueConsultants as order')
          // .where(sql`CAST("order".type as text)`, '=', 'SALE')
          .where('order.commissionAmount', '!=', 0)
          .where('order.consultorId', '!=', 0)
          .$if(!!from, (qb) => qb.where('order.paymentDate', '>=', from))
          .$if(!!to, (qb) => qb.where('order.paymentDate', '<=', to))
          .$if(titleIds && titleIds?.length > 0, (qb) => qb.where('order.consultorTitleId', 'in', titleIds))
          .$if(staffIds && staffIds?.length > 0, (a) => a.where('order.consultorId', 'in', staffIds))
          .$if(!!search, (qb) =>
            qb.where((eb) =>
              eb.or([
                eb('order.customerName', 'ilike', `%${search}%`),
                ...((!Number.isNaN(Number(search)) && Number(search))
                  ? [eb('order.customerId', '=', Number(search))]
                  : []),
              ])))
          .select([
            'order.consultorId',
            sql<number>`COALESCE(SUM(commission_amount), 0)`.as('commissionAmount'),
          ])
          .groupBy('order.consultorId'))
      .selectFrom('authServiceUsers as staffs')
      .innerJoin('authServicesUsersCategories as userCategorieBranch', 'staffs.id', 'userCategorieBranch.userId')
      .innerJoin('authServiceCategories as branch', (join) =>
        join
          .onRef('branch.id', '=', 'userCategorieBranch.categoryId')
          .on(sql<string>`branch.category_type::TEXT`, '=', CategoryType.branch))

      // Loại 1
      .leftJoin('firstOrder', 'staffs.id', 'firstOrder.creatorIdOfCustomer')

      // Loại 3, 4
      .leftJoin('revenueConsultants', 'revenueConsultants.consultorId', 'staffs.id')
      .leftJoin('bonusCommissions', 'bonusCommissions.id', 'staffs.id')

      .where('staffs.platformId', '=', platformId)
      .$if(staffIds && staffIds?.length > 0, (qb) => qb.where('staffs.id', 'in', staffIds))
      .$if(
        titleIds && titleIds?.length > 0,
        (qb) => qb.innerJoin('authServicesUsersCategories as userCategorieTitle', 'staffs.id', 'userCategorieTitle.userId')
          .where('userCategorieTitle.categoryId', 'in', titleIds),
      )
      .$if(branchIds && branchIds?.length > 0, (qb) => qb.where('branch.id', 'in', branchIds))
      .select([
        sql<string>`staffs.id`.as('id'),
        'staffs.name',
        'branch.name as branchName',
        sql<number>`COALESCE(SUM(first_order.vip_service_commission_amount), 0)::TEXT`.as('totalVipServiceCommissionAmount'),
        sql<number>`COALESCE(SUM(CASE WHEN first_order.order_total_amount < 400000 THEN first_order.order_commission_amount END), 0)::TEXT`.as('totalCommissionBelow400k'),
        sql<number>`COALESCE(SUM(CASE WHEN first_order.order_total_amount BETWEEN 400000 AND 800000 THEN first_order.order_commission_amount END), 0)::TEXT`.as('totalCommission400kTo800k'),
        sql<number>`COALESCE(SUM(CASE WHEN first_order.order_total_amount > 800000 THEN first_order.order_commission_amount END), 0)::TEXT`.as('totalCommissionAbove800k'),
        sql<number>`COALESCE(SUM(first_order.total_commission_amount), 0)::TEXT`.as('totalFirstOrder'),
        sql<number>`COALESCE(revenue_consultants.commission_amount, 0)::TEXT`.as('totalSalesBonus'),
        sql<number>`COALESCE(bonus_commissions.bonus_type3, 0)::TEXT`.as('totalBonusType3'),
        sql<number>`COALESCE(bonus_commissions.bonus_type4, 0)::TEXT`.as('totalBonusType4'),
        sql<number>`COALESCE(COUNT(DISTINCT CASE WHEN first_order.has_vip_service = true THEN first_order.order_id END), 0)::TEXT`.as('countVipServiceOrders'),
        sql<number>`COALESCE(COUNT(DISTINCT CASE WHEN first_order.order_total_amount < 400000 THEN first_order.order_id END), 0)::TEXT`.as('countOrdersBelow400k'),
        sql<number>`COALESCE(COUNT(DISTINCT CASE WHEN first_order.order_total_amount BETWEEN 400000 AND 800000 THEN first_order.order_id END), 0)::TEXT`.as('countOrders400kTo800k'),
        sql<number>`COALESCE(COUNT(DISTINCT CASE WHEN first_order.order_total_amount > 800000 THEN first_order.order_id END), 0)::TEXT`.as('countOrdersAbove800k'),
        sql<number>`
        (COALESCE(SUM(first_order.total_commission_amount), 0) 
          + COALESCE(revenue_consultants.commission_amount, 0) 
          + COALESCE(bonus_commissions.bonus_type3, 0)
          + COALESCE(bonus_commissions.bonus_type4, 0))::TEXT`
          .as('totalBonus'),
      ])
      .groupBy(['staffs.id', 'staffs.name', 'branch.name', 'bonusCommissions.bonusType3', 'bonusCommissions.bonusType4', 'revenueConsultants.commissionAmount'])
      .orderBy(['staffs.id asc', 'staffs.name desc'])
      .distinctOn('staffs.id')
      .offset(offset)
      .limit(limit)
      .execute();
  }

  async getCustomerTiers(platformId: number, ids: number[]) {
    return this.prismaService.customerServiceTier.findMany({
      where: {
        platformId,
        id: { in: ids },
      },
    });
  }

  async getVIPServiceCustomers(
    platformId: number,
    filter: FilterUsedVIPServiceCustomerParams,
    limit: number,
    offset: number,
  ) {
    return this.prismaService.reportServiceUsedVIPService.findMany({
      where: {
        platformId,
        ...((filter.from || filter.to) && {
          paymentDate: {
            ...(filter.from && { gte: filter.from }),
            ...(filter.to && { lt: filter.to }),
          },
        }),
        ...((filter.serviceUsageDateFrom || filter.serviceUsageDateTo) && {
          usedAt: {
            ...(filter.serviceUsageDateFrom && { gte: filter.serviceUsageDateFrom }),
            ...(filter.serviceUsageDateTo && { lt: filter.serviceUsageDateTo }),
          },
        }),
      },
      take: limit,
      skip: offset,
      orderBy: {
        paymentDate: 'desc',
      },
    });
  }

  private async getAcceptTitlesByReportCode(platformId: number, code: string) {
    const reportTypeDetail = await this.prismaService.reportServiceReportType.findFirst({
      where: {
        platformId,
        code,
      },
      select: {
        id: true,
        reportServiceCommissionTitle: {
          select: {
            titleId: true,
            title: {
              select: {
                name: true,
              },
            },
          },
        },
      },
    });
    const acceptTitles = reportTypeDetail?.reportServiceCommissionTitle?.map((item) => item.title.name);
    return acceptTitles;
  }

  async sumReportStaffCommissionByOrderGroupProduct(platformId: number, filter: FilterStaffCommissionByOrderParams) {
    const {
      from, to, productIds, staffIds, branchIds, search,
    } = filter;

    const acceptTitles = await this.getAcceptTitlesByReportCode(platformId, REPORT_TYPES.COMMISSION_STAFF_BY_ORDER_GROUP_PRODUCT.code);

    return this.prismaService.reportServiceStaffOrderCommission.aggregate({
      where: {
        ...((!!from || !!to) && {
          dateCreatedAt: {
            ...(!!from && { gte: from }),
            ...(!!to && { lte: to }),
          },
        }),
        ...(!!productIds?.length && { productId: { in: productIds } }),
        ...(!!staffIds?.length && { createdById: { in: staffIds } }),
        ...(!!acceptTitles?.length && { createdByTitleName: { in: acceptTitles } }),
        ...(!!branchIds?.length && { branchId: { in: branchIds } }),
        ...(!!search && {
          OR: [
            {
              customerName: { contains: search, mode: 'insensitive' },
            },
            ...(!Number.isNaN(Number(search)) ? [{ customerId: { equals: Number(search) } }] : []),
          ],
        }),
      },
      _sum: {
        commissionReceived: true,
      },
    });
  }

  async countReportStaffCommissionByOrderGroupProduct(platformId: number, filter: FilterStaffCommissionByOrderParams) {
    const {
      from, to, productIds, staffIds, branchIds,
    } = filter;

    const acceptTitles = await this.getAcceptTitlesByReportCode(platformId, REPORT_TYPES.COMMISSION_STAFF_BY_ORDER_GROUP_PRODUCT.code);

    return this.prismaService.reportServiceStaffOrderCommission.groupBy({
      by: ['productId', 'productName', 'uomName', 'createdById', 'createdByName', 'createdByTitleName', 'branchName', 'commissionRate', 'price'],
      where: {
        ...((!!from || !!to) && {
          dateCreatedAt: {
            ...(!!from && { gte: from }),
            ...(!!to && { lte: to }),
          },
        }),
        ...(!!productIds?.length && { productId: { in: productIds } }),
        ...(!!staffIds?.length && { createdById: { in: staffIds } }),
        ...(!!acceptTitles?.length && { createdByTitleName: { in: acceptTitles } }),
        ...(!!branchIds?.length && { branchId: { in: branchIds } }),
      },
    });
  }

  async countReportClinicUsage(platformId: number, filter: FilterClinicParams) {
    const acceptTitles = await this.getAcceptTitlesByReportCode(platformId, REPORT_TYPES.CLINIC_USAGE.code);

    const {
      from, to, staffIds, branchIds, isApproved, search,
    } = filter;
    return this.prismaService.reportServiceClinicUsage.count({
      where: {
        ...(isApproved !== undefined && { isApproved }),
        ...((!!from || !!to) && {
          dateCreated: {
            ...(!!from && { gte: from }),
            ...(!!to && { lte: to }),
          },
        }),
        ...(!!staffIds?.length && { createdById: { in: staffIds } }),
        ...(!!branchIds?.length && { branchId: { in: branchIds } }),
        ...(!!search && {
          OR: [
            {
              customerName: { contains: search, mode: 'insensitive' },
            },
            ...(!Number.isNaN(Number(search)) ? [{ customerId: { equals: Number(search) } }] : []),
          ],
        }),
        ...(!!acceptTitles?.length && { createdByTitleName: { in: acceptTitles } }),
      },
      orderBy: [
        { orderCode: 'asc' },
        { dateCreated: 'asc' },
      ],
    });
  }

  async sumReportClinicUsage(platformId: number, filter: FilterClinicParams) {
    const acceptTitles = await this.getAcceptTitlesByReportCode(platformId, REPORT_TYPES.CLINIC_USAGE.code);

    const {
      from, to, staffIds, branchIds, isApproved, search,
    } = filter;
    return this.prismaService.reportServiceClinicUsage.aggregate({
      where: {
        ...(
          isApproved !== undefined && {
            isApproved,
          }
        ),
        ...((!!from || !!to) && {
          dateCreated: {
            ...(!!from && { gte: from }),
            ...(!!to && { lte: to }),
          },
        }),
        ...(!!staffIds?.length && { createdById: { in: staffIds } }),
        ...(!!branchIds?.length && { branchId: { in: branchIds } }),
        ...(!!search && {
          OR: [
            {
              customerName: { contains: search, mode: 'insensitive' },
            },
            ...(!Number.isNaN(Number(search)) ? [{ customerId: { equals: Number(search) } }] : []),
          ],
        }),
        ...(!!acceptTitles?.length && { createdByTitleName: { in: acceptTitles } }),
      },
      _sum: {
        commissionReceived: true,
        averageCompletionTime: true,
      },
      orderBy: [
        { orderCode: 'asc' },
        { dateCreated: 'asc' },
      ],
    });
  }

  async sumReportStaffCommissionByOrder(platformId: number, filter: FilterStaffCommissionByOrderParams) {
    const acceptTitles = await this.getAcceptTitlesByReportCode(platformId, REPORT_TYPES.COMMISSION_STAFF_BY_ORDER_GROUP_STAFF.code);

    const {
      from, to, productIds, staffIds, branchIds, search,
    } = filter;

    return this.prismaService.reportServiceStaffOrderCommission.aggregate({
      where: {
        ...((!!from || !!to) && {
          dateCreatedAt: {
            ...(!!from && { gte: from }),
            ...(!!to && { lte: to }),
          },
        }),
        ...(productIds?.length > 0 && { productId: { in: productIds } }),
        ...(staffIds?.length > 0 && { createdById: { in: staffIds } }),
        ...(branchIds?.length > 0 ? { branchId: { in: branchIds } } : {}),
        ...(!!search && {
          OR: [
            {
              customerName: { contains: search, mode: 'insensitive' },
            },
            ...(!Number.isNaN(Number(search)) ? [{ customerId: { equals: Number(search) } }] : []),
          ],
        }),
        ...(!!acceptTitles && { createdByTitleName: { in: acceptTitles } }),
      },
      _sum: {
        commissionReceived: true,
      },
    });
  }

  async sumReportStaffClinicUsageByShift(platformId: number, filter: FilterClinicParams) {
    const acceptTitles = await this.getAcceptTitlesByReportCode(platformId, REPORT_TYPES.CLINIC_USAGE.code);

    const {
      from, to, staffIds, branchIds, search,
    } = filter;

    return this.prismaService.reportServiceClinicUsage.aggregate({
      where: {
        isApproved: true,
        ...((!!from || !!to) && {
          dateCreated: {
            ...(!!from && { gte: from }),
            ...(!!to && { lte: to }),
          },
        }),
        ...(!!staffIds?.length && { createdById: { in: staffIds } }),
        ...(!!branchIds?.length && { branchId: { in: branchIds } }),
        ...(!!search && {
          OR: [
            {
              customerName: { contains: search, mode: 'insensitive' },
            },
            ...(!Number.isNaN(Number(search)) ? [{ customerId: { equals: Number(search) } }] : []),
          ],
        }),
        ...(!!acceptTitles?.length && { createdByTitleName: { in: acceptTitles } }),
      },
      _sum: {
        averageCompletionTime: true,
        commissionReceived: true,
      },
    });
  }

  async sumReportGeneralSale(platformId: number, filter: FilterGeneralPharmacistParams) {
    const {
      from, to, branchIds, titleIds, staffIds, search,
    } = filter;

    // Create base query
    const baseQuery = this.prismaService.kysely
      .with('staffCounts', (eb) => eb.selectFrom('reportServiceVipPurchaseGroups as secondOrder')
        .leftJoin('reportServiceAssignedStaffs as assignedStaff', 'secondOrder.id', 'assignedStaff.purchaseGroupId')
        .select([
          'secondOrder.id',
          sql<number>`count(assigned_staff.id) filter (where assigned_staff.role::TEXT = 'VIP_CONSULTANT')`.as('vipConsultantCount'),
        ])
        .$if(!!from, (qb) => qb.where('secondOrder.paymentDate', '>=', from))
        .$if(!!to, (qb) => qb.where('secondOrder.paymentDate', '<=', to))
        .groupBy('secondOrder.id'))
      .with('bonusCalculations', (sub) =>
        sub.selectFrom('authServiceUsers as staffs')
          .leftJoin('reportServiceAssignedStaffs as assignedStaff', (join) =>
            join.onRef('assignedStaff.staffId', '=', 'staffs.id')
              .on(sql<string>`assigned_staff.role::TEXT`, '=', 'VIP_CONSULTANT'))
          .innerJoin('reportServiceVipPurchaseGroups as secondOrder', 'secondOrder.id', 'assignedStaff.purchaseGroupId')
          .leftJoin('staffCounts', 'staffCounts.id', 'secondOrder.id')
          .leftJoin('reportServiceReportTypes as reportType', 'reportType.id', 'secondOrder.reportTypeId')
          .$if(!!from, (qb) => qb.where('secondOrder.paymentDate', '>=', from))
          .$if(!!to, (qb) => qb.where('secondOrder.paymentDate', '<=', to))
          .$if(branchIds && branchIds?.length > 0, (qb) => qb.where('secondOrder.branchId', 'in', branchIds))
          .$if(titleIds && titleIds?.length > 0, (qb) => qb.where('assignedStaff.titleId', 'in', titleIds))
          // .$if(staffIds && staffIds?.length > 0, (sub) => sub.where('staffs.id', 'in', staffIds))
          .$if(!!search, (qb) =>
            qb.where((eb) =>
              eb.or([
                eb('secondOrder.customerName', 'ilike', `%${search}%`),
                ...((!Number.isNaN(Number(search)) && Number(search))
                  ? [eb('secondOrder.customerId', '=', Number(search))]
                  : []),
              ])))
          .select([
            'staffs.id',
            sql<number>`
              CASE 
                  WHEN report_type.code = 'REPORT_TYPE_3' AND staff_counts.vip_consultant_count > 0 
                      THEN ROUND(SUM(second_order.bonus_amount), 0)
                  ELSE 0 
              END`.as('bonusType3'),
            sql<number>`
              CASE 
                  WHEN report_type.code = 'REPORT_TYPE_4' AND staff_counts.vip_consultant_count > 0 
                      THEN ROUND(SUM(second_order.bonus_amount), 0)
                  ELSE 0 
              END`.as('bonusType4'),
          ])
          .groupBy(['staffs.id', 'reportType.code', 'staffCounts.vipConsultantCount']))
      .with('bonusCommissions', (eb) =>
        eb.selectFrom('bonusCalculations as bonus')
          .select(({ fn }) => [
            'bonus.id',
            fn.sum<number>('bonus.bonusType3').as('bonusType3'),
            fn.sum<number>('bonus.bonusType4').as('bonusType4'),
          ])
          .groupBy('bonus.id'))
      .with('firstOrder', (cte) =>
        cte.selectFrom('reportServiceFirstOrderCommissions as order')
          // .where((eb) =>
          //   eb('order.vipServiceTypeName', '=', 'VIP_SERVICE_TYPE_1').or('order.vipServiceTypeName', 'is', null))
          .$if(!!from, (qb) => qb.where('order.orderPaidAt', '>=', from))
          .$if(!!to, (qb) => qb.where('order.orderPaidAt', '<=', to))
          .$if(titleIds && titleIds?.length > 0, (sub) => sub.where('order.creatorTitleIdOfCustomer', 'in', titleIds))
          .$if(staffIds && staffIds?.length > 0, (sub) => sub.where('order.creatorIdOfCustomer', 'in', staffIds))
          .$if(!!search, (qb) =>
            qb.where((eb) =>
              eb.or([
                eb('order.customerName', 'ilike', `%${search}%`),
                ...((!Number.isNaN(Number(search)) && Number(search))
                  ? [eb('order.customerId', '=', Number(search))]
                  : []),
              ])))
          .groupBy('order.creatorIdOfCustomer')
          .select(({ fn }) => [
            fn.sum('order.totalCommissionAmount').as('totalCommissionAmount'),
            'order.creatorIdOfCustomer',
          ]))
      .with('revenueConsultants', (cte) =>
        cte.selectFrom('reportServiceCommissionRevenueConsultants as order')
          // .where(sql`CAST("order".type as text)`, '=', 'NURSE')
          .where('order.consultorId', '!=', 0)
          .where('order.commissionAmount', '!=', 0)
          .$if(!!from, (qb) => qb.where('order.paymentDate', '>=', from))
          .$if(!!to, (qb) => qb.where('order.paymentDate', '<=', to))
          .$if(titleIds && titleIds?.length > 0, (qb) => qb.where('order.consultorTitleId', 'in', titleIds))
          .$if(staffIds && staffIds?.length > 0, (sub) => sub.where('order.consultorId', 'in', staffIds))
          .$if(!!search, (qb) =>
            qb.where((eb) =>
              eb.or([
                eb('order.customerName', 'ilike', `%${search}%`),
                ...((!Number.isNaN(Number(search)) && Number(search))
                  ? [eb('order.customerId', '=', Number(search))]
                  : []),
              ])))
          .select([
            'order.consultorId',
            sql<number>`COALESCE(SUM(commission_amount), 0)`.as('commissionAmount'),
          ])
          .groupBy('order.consultorId'))
      .selectFrom('authServiceUsers as staffs')
      .innerJoin('authServicesUsersCategories as userCategorieBranch', 'staffs.id', 'userCategorieBranch.userId')
      .innerJoin('authServiceCategories as branch', (join) =>
        join
          .onRef('branch.id', '=', 'userCategorieBranch.categoryId')
          .on(sql<string>`branch.category_type::TEXT`, '=', CategoryType.branch))
      .leftJoin('firstOrder', 'staffs.id', 'firstOrder.creatorIdOfCustomer')
      .leftJoin('revenueConsultants', 'revenueConsultants.consultorId', 'staffs.id')
      .leftJoin('bonusCommissions', 'bonusCommissions.id', 'staffs.id')
      .where('staffs.platformId', '=', platformId)
      .$if(staffIds && staffIds?.length > 0, (qb) => qb.where('staffs.id', 'in', staffIds))
      .$if(
        titleIds && titleIds?.length > 0,
        (qb) => qb.innerJoin('authServicesUsersCategories as userCategorieTitle', 'staffs.id', 'userCategorieTitle.userId')
          .where('userCategorieTitle.categoryId', 'in', titleIds),
      )
      .$if(branchIds && branchIds?.length > 0, (qb) => qb.where('userCategorieBranch.categoryId', 'in', branchIds));

    // Execute the final query to get total bonus
    const result = await baseQuery
      .select(
        sql<number>`SUM(
          COALESCE(first_order.total_commission_amount, 0) 
          + COALESCE(revenue_consultants.commission_amount, 0) 
          + COALESCE(bonus_commissions.bonus_type3, 0)
          + COALESCE(bonus_commissions.bonus_type4, 0)
        )::TEXT`.as('grandTotalBonus'),
      )
      .groupBy(['staffs.id', 'staffs.name', 'branch.name', 'revenueConsultants.commissionAmount', 'bonusCommissions.bonusType3', 'bonusCommissions.bonusType4'])
      .executeTakeFirstOrThrow();

    return result;
  }

  async sumReportGeneralPharmacist(platformId: number, filter: FilterGeneralPharmacistParams) {
    const {
      from, to, branchIds, titleIds, staffIds, search,
    } = filter;

    // Định nghĩa baseQuery chứa tất cả CTE và joins
    const baseQuery = this.prismaService.kysely
      .with('staffCounts', (eb) => eb.selectFrom('reportServiceVipPurchaseGroups as secondOrder')
        .leftJoin('reportServiceAssignedStaffs as assignedStaff', 'secondOrder.id', 'assignedStaff.purchaseGroupId')
        .select([
          'secondOrder.id',
          sql`count(assigned_staff.id) filter (where assigned_staff.role::TEXT = 'VIP_CONSULTANT')`.as('vipConsultantCount'),
        ])
        .$if(!!from, (qb) => qb.where('secondOrder.paymentDate', '>=', from))
        .$if(!!to, (qb) => qb.where('secondOrder.paymentDate', '<=', to))
        .groupBy('secondOrder.id'))
      .with('bonusCalculations', (sub) =>
        sub.selectFrom('authServiceUsers as staffs')
          .leftJoin('reportServiceAssignedStaffs as assignedStaff', (join) =>
            join.onRef('assignedStaff.staffId', '=', 'staffs.id')
              .on(sql`assigned_staff.role::TEXT`, '=', 'VIP_CONSULTANT'))
          .innerJoin('reportServiceVipPurchaseGroups as secondOrder', 'secondOrder.id', 'assignedStaff.purchaseGroupId')
          .leftJoin('staffCounts', 'staffCounts.id', 'secondOrder.id')
          .leftJoin('reportServiceReportTypes as reportType', 'reportType.id', 'secondOrder.reportTypeId')
          .$if(!!from, (qb) => qb.where('secondOrder.paymentDate', '>=', from))
          .$if(!!to, (qb) => qb.where('secondOrder.paymentDate', '<=', to))
          .$if(branchIds && branchIds?.length > 0, (qb) => qb.where('secondOrder.branchId', 'in', branchIds))
          .$if(titleIds && titleIds?.length > 0, (qb) => qb.where('assignedStaff.titleId', 'in', titleIds))
          .$if(!!search, (qb) =>
            qb.where((eb) =>
              eb.or([
                eb('secondOrder.customerName', 'ilike', `%${search}%`),
                ...((!Number.isNaN(Number(search)) && Number(search))
                  ? [eb('secondOrder.customerId', '=', Number(search))]
                  : []),
              ])))
          .select([
            'staffs.id',
            sql`
          CASE 
              WHEN report_type.code = 'REPORT_TYPE_3' AND staff_counts.vip_consultant_count > 0 
                  THEN ROUND(SUM(second_order.bonus_amount), 0)
              ELSE 0 
          END`.as('bonusType3'),
            sql`
          CASE 
              WHEN report_type.code = 'REPORT_TYPE_4' AND staff_counts.vip_consultant_count > 0 
                  THEN ROUND(SUM(second_order.bonus_amount), 0)
              ELSE 0 
          END`.as('bonusType4'),
          ])
          .groupBy(['staffs.id', 'reportType.code', 'staffCounts.vipConsultantCount']))
      .with('bonusCommissions', (eb) =>
        eb.selectFrom('bonusCalculations as bonus')
          .select(({ fn }) => [
            'bonus.id',
            fn.sum('bonus.bonusType3').as('bonusType3'),
            fn.sum('bonus.bonusType4').as('bonusType4'),
          ])
          .groupBy('bonus.id'))
      .with('firstOrder', (cte) =>
        cte.selectFrom('reportServiceFirstOrderCommissions as order')
          // .where((eb) =>
          //   eb('order.vipServiceTypeName', '=', 'VIP_SERVICE_TYPE_1').or('order.vipServiceTypeName', 'is', null))
          .$if(!!from, (qb) => qb.where('order.orderPaidAt', '>=', from))
          .$if(!!to, (qb) => qb.where('order.orderPaidAt', '<=', to))
          .$if(titleIds && titleIds?.length > 0, (sub) => sub.where('order.creatorTitleIdOfCustomer', 'in', titleIds))
          .$if(staffIds && staffIds?.length > 0, (sub) => sub.where('order.creatorIdOfCustomer', 'in', staffIds))
          .$if(!!search, (qb) =>
            qb.where((eb) =>
              eb.or([
                eb('order.customerName', 'ilike', `%${search}%`),
                ...((!Number.isNaN(Number(search)) && Number(search))
                  ? [eb('order.customerId', '=', Number(search))]
                  : []),
              ])))
          .groupBy('order.creatorIdOfCustomer')
          .select(({ fn }) => [
            fn.sum('order.totalCommissionAmount').as('totalCommissionAmount'),
            'order.creatorIdOfCustomer',
          ]))
      .with('revenueConsultants', (cte) =>
        cte.selectFrom('reportServiceCommissionRevenueConsultants as order')
          // .where(sql`CAST("order".type as text)`, '=', 'NURSE')
          .where('order.consultorId', '!=', 0)
          .where('order.commissionAmount', '!=', 0)
          .$if(!!from, (qb) => qb.where('order.paymentDate', '>=', from))
          .$if(!!to, (qb) => qb.where('order.paymentDate', '<=', to))
          .$if(titleIds && titleIds?.length > 0, (qb) => qb.where('order.consultorTitleId', 'in', titleIds))
          .$if(staffIds && staffIds?.length > 0, (sub) => sub.where('order.consultorId', 'in', staffIds))
          .$if(!!search, (qb) =>
            qb.where((eb) =>
              eb.or([
                eb('order.customerName', 'ilike', `%${search}%`),
                ...((!Number.isNaN(Number(search)) && Number(search))
                  ? [eb('order.customerId', '=', Number(search))]
                  : []),
              ])))
          .select([
            'order.consultorId',
            sql`COALESCE(SUM(commission_amount), 0)`.as('commissionAmount'),
          ])
          .groupBy('order.consultorId'))
      .selectFrom('authServiceUsers as staffs')
      .leftJoin('firstOrder', 'staffs.id', 'firstOrder.creatorIdOfCustomer')
      .leftJoin('revenueConsultants', 'revenueConsultants.consultorId', 'staffs.id')
      .leftJoin('bonusCommissions', 'bonusCommissions.id', 'staffs.id')
      .where('staffs.platformId', '=', platformId)
      .$if(staffIds && staffIds?.length > 0, (qb) => qb.where('staffs.id', 'in', staffIds))
      .$if(
        titleIds && titleIds?.length > 0,
        (qb) => qb.innerJoin('authServicesUsersCategories as userCategorieTitle', 'staffs.id', 'userCategorieTitle.userId')
          .where('userCategorieTitle.categoryId', 'in', titleIds),
      )
      .$if(
        branchIds && branchIds?.length > 0,
        (qb) => qb.innerJoin('authServicesUsersCategories as userCategoyBranch', 'staffs.id', 'userCategoyBranch.userId')
          .where('userCategoyBranch.categoryId', 'in', branchIds),
      );

    // Truy vấn cuối cùng tính tổng bonus
    return baseQuery
      .select([
        sql`COALESCE(SUM(
      COALESCE(first_order.total_commission_amount, 0) 
      + COALESCE(revenue_consultants.commission_amount, 0) 
      + COALESCE(bonus_commissions.bonus_type3, 0)
      + COALESCE(bonus_commissions.bonus_type4, 0)
      ), 0)::TEXT`.as('totalBonus'),
      ])
      .executeTakeFirstOrThrow();
  }

  async countFirstOrderCommissions(filter: FilterReportFirstOrderCommissionsParams) {
    const {
      platformId, from, to, titleIds, staffIds, search,
    } = filter;

    return this.prismaService.kysely
      .selectFrom('reportServiceFirstOrderCommissions as commissions')
      .select(({ fn }) => [
        fn.count<number>('commissions.id').as('total'),
      ])
      .where('commissions.platformId', '=', platformId)
      .$if(!!from, (qb) => qb.where('commissions.orderPaidAt', '>=', from))
      .$if(!!to, (qb) => qb.where('commissions.orderPaidAt', '<', to))
      .$if(!!titleIds && titleIds?.length > 0, (qb) => qb.where('commissions.creatorTitleIdOfCustomer', 'in', titleIds))
      .$if(!!staffIds && staffIds?.length > 0, (qb) => qb.where('commissions.creatorIdOfCustomer', 'in', staffIds))
      .$if(!!search, (qb) =>
        qb.where((eb) =>
          eb.or([
            eb('commissions.customerName', 'ilike', `%${search}%`),
            ...((!Number.isNaN(Number(search)) && Number(search))
              ? [eb('commissions.customerId', '=', Number(search))]
              : []),
          ])))
      .executeTakeFirst();
  }

  async countReportCommissionRevenueConsultant(
    platformId: number,
    filter: FilterReportServiceCommissionRevenueConsultantParams,
  ) {
    return this.prismaService.reportServiceCommissionRevenueConsultant.count({
      where: {
        platformId,
        consultorId: { not: 0 },
        paymentDate: {
          gte: filter.from,
          lte: filter.to,
        },
        commissionAmount: { not: 0 },
        ...(filter.type && { type: filter.type }),
        ...(filter.staffIds?.length > 0 && { consultorId: { in: filter.staffIds } }),
        ...(!!filter.search && {
          OR: [
            {
              customerName: { contains: filter.search, mode: 'insensitive' },
            },
            ...(!Number.isNaN(Number(filter.search)) ? [{ customerId: { equals: Number(filter.search) } }] : []),
          ],
        }),
        ...(filter.consultorTitleIds?.length > 0 && { consultorTitleId: { in: filter.consultorTitleIds } }),
      },
    });
  }

  async countReportVipPurchaseGroup(platformId: number, type: string, filter: FilterVipPurchaseGroupParams) {
    return this.prismaService.reportServiceVipPurchaseGroup.count({
      where: {
        platformId,
        reportType: {
          code: type,
        },
        ...(!!filter.from && { paymentDate: { gte: filter.from } }),
        ...(!!filter.to && { paymentDate: { lte: filter.to } }),
        ...(!!filter.from && !!filter.to && { paymentDate: { lte: filter.to, gte: filter.from } }),
        ...(!!filter.branchIds?.length && { branchId: { in: filter.branchIds } }),
        ...(!!filter.search && {
          OR: [
            {
              customerName: { contains: filter.search, mode: 'insensitive' },
            },
            ...(!Number.isNaN(Number(filter.search)) ? [{ customerId: { equals: Number(filter.search) } }] : []),
          ],
        }),
        ...((!!filter.titleIds?.length || !!filter.staffIds?.length) && {
          assignedStaffs: {
            some: {
              ...(!!filter.titleIds?.length && { titleId: { in: filter.titleIds } }),
              ...(!!filter.staffIds?.length && { staffId: { in: filter.staffIds } }),
              role: AssignedRole.VIP_CONSULTANT,
            },
          },
        }),
        commissionDetails: {
          some: {
            rewarded: true,
          },
        },
      },
    });
  }

  async sumReportVipPurchaseGroup(platformId: number, type: string, filter: FilterVipPurchaseGroupParams) {
    return this.prismaService.reportServiceVipPurchaseGroup.aggregate({
      where: {
        platformId,
        reportType: {
          code: type,
        },
        ...(!!filter.from && { paymentDate: { gte: filter.from } }),
        ...(!!filter.to && { paymentDate: { lte: filter.to } }),
        ...(!!filter.from && !!filter.to && { paymentDate: { lte: filter.to, gte: filter.from } }),
        ...(!!filter.branchIds?.length && { branchId: { in: filter.branchIds } }),
        ...(!!filter.search && {
          OR: [
            {
              customerName: { contains: filter.search, mode: 'insensitive' },
            },
            ...(!Number.isNaN(Number(filter.search)) ? [{ customerId: { equals: Number(filter.search) } }] : []),
          ],
        }),
        ...((!!filter.titleIds?.length || !!filter.staffIds?.length) && {
          assignedStaffs: {
            some: {
              ...(!!filter.titleIds?.length && { titleId: { in: filter.titleIds } }),
              ...(!!filter.staffIds?.length && { staffId: { in: filter.staffIds } }),
              role: AssignedRole.VIP_CONSULTANT,
            },
          },
        }),
        commissionDetails: {
          some: {
            rewarded: true,
          },
        },
      },
      _sum: {
        bonusAmount: true,
      },
    });
  }

  async countReportStaffCommissionByOrderGroupStaff(platformId: number, filter: FilterStaffCommissionByOrderParams) {
    const acceptTitles = await this.getAcceptTitlesByReportCode(platformId, REPORT_TYPES.COMMISSION_STAFF_BY_ORDER_GROUP_STAFF.code);

    const {
      from, to, productIds, staffIds, branchIds, search,
    } = filter;
    const rowCount = await this.prismaService.kysely
      .selectFrom('reportServiceStaffOrderCommissions as c')
      .select(sql`COUNT(*)`.as('totalCount'))
      .$if(!!from, (qb) => qb.where('c.dateCreatedAt', '>=', from))
      .$if(!!to, (qb) => qb.where('c.dateCreatedAt', '<=', to))
      .$if(productIds && productIds.length > 0, (qb) => qb.where('c.productId', 'in', productIds))
      .$if(staffIds && staffIds.length > 0, (qb) => qb.where('c.createdById', 'in', staffIds))
      .$if(acceptTitles && acceptTitles.length > 0, (qb) => qb.where('c.createdByTitleName', 'in', acceptTitles))
      .$if(branchIds && branchIds.length > 0, (qb) => qb.where('c.branchId', 'in', branchIds))
      .$if(!!search, (qb) =>
        qb.where((eb) =>
          eb.or([
            eb('c.customerName', 'ilike', `%${search}%`),
            ...((!Number.isNaN(Number(search)) && Number(search))
              ? [eb('c.customerId', '=', Number(search))]
              : []),
          ])))
      .groupBy(['c.createdById', 'c.createdByName', 'c.createdByTitleName', 'c.branchName'])
      .execute();

    return rowCount?.length ?? 0;
  }

  async sumReportStaffCommissionByOrderGroupStaff(platformId: number, filter: FilterStaffCommissionByOrderParams) {
    const acceptTitles = await this.getAcceptTitlesByReportCode(platformId, REPORT_TYPES.COMMISSION_STAFF_BY_ORDER_GROUP_STAFF.code);

    const {
      from, to, productIds, staffIds, branchIds, search,
    } = filter;
    return this.prismaService.reportServiceStaffOrderCommission.groupBy({
      by: ['createdById', 'createdByName', 'createdByTitleName', 'branchName'],
      where: {
        ...((!!from || !!to) && {
          dateCreatedAt: {
            ...(!!from && { gte: from }),
            ...(!!to && { lte: to }),
          },
        }),
        ...(!!productIds?.length && { productId: { in: productIds } }),
        ...(!!staffIds?.length && { createdById: { in: staffIds } }),
        ...(!!acceptTitles?.length && { createdByTitleName: { in: acceptTitles } }),
        ...(!!branchIds?.length && { branchId: { in: branchIds } }),
        ...(!!search && {
          OR: [
            {
              customerName: { contains: search, mode: 'insensitive' },
            },
            ...(!Number.isNaN(Number(search)) ? [{ customerId: { equals: Number(search) } }] : []),
          ],
        }),
      },
      _sum: {
        commissionReceived: true,
      },
    });
  }

  async countReportStaffClinicUsageByShift(platformId: number, filter: FilterClinicParams) {
    const acceptTitles = await this.getAcceptTitlesByReportCode(platformId, REPORT_TYPES.CLINIC_USAGE.code);

    const {
      from, to, staffIds, branchIds, search,
    } = filter;

    const reportClinicUsage = await this.prismaService.reportServiceClinicUsage.groupBy({
      by: ['createdById', 'branchName', 'createdByName', 'branchId', 'createdByTitleName'], // Group by createdById and branchName
      where: {
        isApproved: true,
        ...((!!from || !!to) && {
          dateCreated: {
            ...(!!from && { gte: from }),
            ...(!!to && { lte: to }),
          },
        }),
        ...(!!staffIds?.length && { createdById: { in: staffIds } }),
        ...(!!branchIds?.length && { branchId: { in: branchIds } }),
        ...(!!search && {
          OR: [
            {
              customerName: { contains: search, mode: 'insensitive' },
            },
            ...(!Number.isNaN(Number(search)) ? [{ customerId: { equals: Number(search) } }] : []),
          ],
        }),
        ...(!!acceptTitles?.length && { createdByTitleName: { in: acceptTitles } }),
      },
    });
    return reportClinicUsage?.length ?? 0;
  }

  async countReportGeneralPharmacist(
    platformId: number,
    filter: FilterGeneralPharmacistParams,
  ) {
    const {
      branchIds, titleIds, staffIds, search, from, to,
    } = filter;

    return this.prismaService.kysely
      .with('staffCounts', (eb) =>
        eb.selectFrom('reportServiceVipPurchaseGroups as secondOrder')
          .leftJoin('reportServiceAssignedStaffs as assignedStaff', 'secondOrder.id', 'assignedStaff.purchaseGroupId')
          .select([
            'secondOrder.id',
            sql<number>`count(assigned_staff.id) filter (where assigned_staff.role::TEXT = 'VIP_CONSULTANT')`.as('vipConsultantCount'),
          ])
          .$if(!!from, (qb) => qb.where('secondOrder.paymentDate', '>=', from))
          .$if(!!to, (qb) => qb.where('secondOrder.paymentDate', '<=', to))
          .groupBy('secondOrder.id'))

      .with('bonusCalculations', (sub) =>
        sub.selectFrom('authServiceUsers as staffs')
          .leftJoin('reportServiceAssignedStaffs as assignedStaff', (join) =>
            join.onRef('assignedStaff.staffId', '=', 'staffs.id')
              .on(sql<string>`assigned_staff.role::TEXT`, '=', 'VIP_CONSULTANT'))
          .innerJoin('reportServiceVipPurchaseGroups as secondOrder', 'secondOrder.id', 'assignedStaff.purchaseGroupId')
          .leftJoin('staffCounts', 'staffCounts.id', 'secondOrder.id')
          .leftJoin('reportServiceReportTypes as reportType', 'reportType.id', 'secondOrder.reportTypeId')
          .$if(!!from, (qb) => qb.where('secondOrder.paymentDate', '>=', from))
          .$if(!!to, (qb) => qb.where('secondOrder.paymentDate', '<=', to))
          .$if(branchIds && branchIds?.length > 0, (qb) => qb.where('secondOrder.branchId', 'in', branchIds))
          .$if(!!search, (qb) =>
            qb.where((eb) =>
              eb.or([
                eb('secondOrder.customerName', 'ilike', `%${search}%`),
                ...((!Number.isNaN(Number(search)) && Number(search))
                  ? [eb('secondOrder.customerId', '=', Number(search))]
                  : []),
              ])))
          .$if(titleIds && titleIds?.length > 0, (qb) => qb.where('assignedStaff.titleId', 'in', titleIds))
          .select(['staffs.id'])
          .groupBy(['staffs.id', 'reportType.code', 'staffCounts.vipConsultantCount']))

      .with('bonusCommissions', (eb) =>
        eb.selectFrom('bonusCalculations as bonus')
          .select(['bonus.id'])
          .groupBy('bonus.id'))

      .with('firstOrder', (cte) =>
        cte.selectFrom('reportServiceFirstOrderCommissions as order')
          // .where((eb) =>
          //   eb('order.vipServiceTypeName', '=', 'VIP_SERVICE_TYPE_1').or('order.vipServiceTypeName', 'is', null))
          .$if(!!from, (qb) => qb.where('order.orderPaidAt', '>=', from))
          .$if(!!to, (qb) => qb.where('order.orderPaidAt', '<=', to))
          .$if(!!search, (qb) =>
            qb.where((eb) =>
              eb.or([
                eb('order.customerName', 'ilike', `%${search}%`),
                ...((!Number.isNaN(Number(search)) && Number(search))
                  ? [eb('order.customerId', '=', Number(search))]
                  : []),
              ])))
          .$if(staffIds && staffIds?.length > 0, (sub) => sub.where('order.creatorIdOfCustomer', 'in', staffIds))
          .$if(titleIds && titleIds?.length > 0, (sub) => sub.where('order.creatorTitleIdOfCustomer', 'in', titleIds))
          .selectAll('order'))

      .with('revenueConsultants', (cte) =>
        cte.selectFrom('reportServiceCommissionRevenueConsultants as order')
          // .where(sql`CAST("order".type as text)`, '=', 'NURSE')
          .where('order.consultorId', '!=', 0)
          .where('order.commissionAmount', '!=', 0)
          .$if(!!from, (qb) => qb.where('order.paymentDate', '>=', from))
          .$if(!!to, (qb) => qb.where('order.paymentDate', '<=', to))
          .$if(titleIds && titleIds?.length > 0, (qb) => qb.where('order.consultorTitleId', 'in', titleIds))
          .$if(staffIds && staffIds?.length > 0, (sub) => sub.where('order.consultorId', 'in', staffIds))
          .$if(!!search, (qb) =>
            qb.where((eb) =>
              eb.or([
                eb('order.customerName', 'ilike', `%${search}%`),
                ...((!Number.isNaN(Number(search)) && Number(search))
                  ? [eb('order.customerId', '=', Number(search))]
                  : []),
              ])))
          .select([
            'order.consultorId',
            sql<number>`COALESCE(SUM(commission_amount), 0)`.as('commissionAmount'),
          ])
          .groupBy('order.consultorId'))

      .selectFrom('authServiceUsers as staffs')
      .leftJoin('firstOrder', 'staffs.id', 'firstOrder.creatorIdOfCustomer')
      .leftJoin('revenueConsultants', 'revenueConsultants.consultorId', 'staffs.id')
      .leftJoin('bonusCommissions', 'bonusCommissions.id', 'staffs.id')
      .where('staffs.platformId', '=', platformId)
      .$if(staffIds && staffIds?.length > 0, (qb) => qb.where('staffs.id', 'in', staffIds))
      .$if(
        titleIds && titleIds?.length > 0,
        (qb) => qb.innerJoin('authServicesUsersCategories as userCategorieTitle', 'staffs.id', 'userCategorieTitle.userId')
          .where('userCategorieTitle.categoryId', 'in', titleIds),
      )
      .$if(
        branchIds && branchIds?.length > 0,
        (qb) => qb.innerJoin('authServicesUsersCategories as userCategoriBranch', 'staffs.id', 'userCategoriBranch.userId')
          .where('userCategoriBranch.categoryId', 'in', branchIds),
      )

      // Only count the distinct number of staff records
      .select(sql<number>`COUNT(DISTINCT staffs.id)`.as('totalCount'))
      .execute();
  }

  async countReportGeneralSale(
    platformId: number,
    filter: FilterGeneralPharmacistParams,
  ) {
    const {
      branchIds, titleIds, staffIds, search, from, to,
    } = filter;

    return this.prismaService.kysely
      .with('staffCounts', (eb) => eb.selectFrom('reportServiceVipPurchaseGroups as secondOrder')
        .leftJoin('reportServiceAssignedStaffs as assignedStaff', 'secondOrder.id', 'assignedStaff.purchaseGroupId')
        .select([
          'secondOrder.id',
          sql<number>`count(assigned_staff.id) filter (where assigned_staff.role::TEXT = 'VIP_CONSULTANT')`.as('vipConsultantCount'),
        ])
        .$if(!!from, (qb) => qb.where('secondOrder.paymentDate', '>=', from))
        .$if(!!to, (qb) => qb.where('secondOrder.paymentDate', '<=', to))
        .groupBy('secondOrder.id'))
      .with('bonusCalculations', (sub) =>
        sub.selectFrom('authServiceUsers as staffs')
          .leftJoin('reportServiceAssignedStaffs as assignedStaff', (join) =>
            join.onRef('assignedStaff.staffId', '=', 'staffs.id')
              .on(sql<string>`assigned_staff.role::TEXT`, '=', 'VIP_CONSULTANT'))
          .innerJoin('reportServiceVipPurchaseGroups as secondOrder', 'secondOrder.id', 'assignedStaff.purchaseGroupId')
          .leftJoin('staffCounts', 'staffCounts.id', 'secondOrder.id')
          .leftJoin('reportServiceReportTypes as reportType', 'reportType.id', 'secondOrder.reportTypeId')
          .$if(!!from, (qb) => qb.where('secondOrder.paymentDate', '>=', from))
          .$if(!!to, (qb) => qb.where('secondOrder.paymentDate', '<=', to))
          .$if(titleIds && titleIds?.length > 0, (qb) => qb.where('assignedStaff.titleId', 'in', titleIds))
          .$if(branchIds && branchIds?.length > 0, (qb) => qb.where('secondOrder.branchId', 'in', branchIds))
          .$if(!!search, (qb) =>
            qb.where((eb) =>
              eb.or([
                eb('secondOrder.customerName', 'ilike', `%${search}%`),
                ...((!Number.isNaN(Number(search)) && Number(search))
                  ? [eb('secondOrder.customerId', '=', Number(search))]
                  : []),
              ])))
          .select([
            'staffs.id',
            sql<number>`
              CASE 
                  WHEN report_type.code = 'REPORT_TYPE_3' AND staff_counts.vip_consultant_count > 0 
                      THEN ROUND(SUM(second_order.bonus_amount), 0)
                  ELSE 0 
              END`.as('bonusType3'),
            sql<number>`
              CASE 
                  WHEN report_type.code = 'REPORT_TYPE_4' AND staff_counts.vip_consultant_count > 0 
                      THEN ROUND(SUM(second_order.bonus_amount), 0)
                  ELSE 0 
              END`.as('bonusType4'),
          ])
          .groupBy(['staffs.id', 'reportType.code', 'staffCounts.vipConsultantCount']))
      .with('bonusCommissions', (eb) =>
        eb.selectFrom('bonusCalculations as bonus')
          .select(({ fn }) => [
            'bonus.id',
            fn.sum<number>('bonus.bonusType3').as('bonusType3'),
            fn.sum<number>('bonus.bonusType4').as('bonusType4'),
          ])
          .groupBy('bonus.id'))
      .with('firstOrder', (cte) =>
        cte.selectFrom('reportServiceFirstOrderCommissions as order')
          // .where((eb) =>
          //   eb('order.vipServiceTypeName', '=', 'VIP_SERVICE_TYPE_1').or('order.vipServiceTypeName', 'is', null))
          .$if(!!from, (qb) => qb.where('order.orderPaidAt', '>=', from))
          .$if(!!to, (qb) => qb.where('order.orderPaidAt', '<=', to))
          .$if(titleIds && titleIds?.length > 0, (sub) => sub.where('order.creatorTitleIdOfCustomer', 'in', titleIds))
          .$if(staffIds && staffIds?.length > 0, (sub) => sub.where('order.creatorIdOfCustomer', 'in', staffIds))
          .$if(!!search, (qb) =>
            qb.where((eb) =>
              eb.or([
                eb('order.customerName', 'ilike', `%${search}%`),
                ...((!Number.isNaN(Number(search)) && Number(search))
                  ? [eb('order.customerId', '=', Number(search))]
                  : []),
              ])))
          .selectAll('order'))
      .with('revenueConsultants', (sub) =>
        sub.selectFrom('reportServiceCommissionRevenueConsultants as order')
          // .where(sql`CAST("order".type as text)`, '=', 'SALE')
          .where('order.consultorId', '!=', 0)
          .where('order.commissionAmount', '!=', 0)
          .$if(!!from, (qb) => qb.where('order.paymentDate', '>=', from))
          .$if(!!to, (qb) => qb.where('order.paymentDate', '<=', to))
          .$if(titleIds && titleIds?.length > 0, (qb) => qb.where('order.consultorTitleId', 'in', titleIds))
          .$if(staffIds && staffIds?.length > 0, (a) => a.where('order.consultorId', 'in', staffIds))
          .$if(!!search, (qb) =>
            qb.where((eb) =>
              eb.or([
                eb('order.customerName', 'ilike', `%${search}%`),
                ...((!Number.isNaN(Number(search)) && Number(search))
                  ? [eb('order.customerId', '=', Number(search))]
                  : []),
              ])))
          .select([
            'order.consultorId',
            sql<number>`COALESCE(SUM(commission_amount), 0)`.as('commissionAmount'),
          ])
          .groupBy('order.consultorId'))
      .selectFrom('authServiceUsers as staffs')

      // Loại 1
      .leftJoin('firstOrder', 'staffs.id', 'firstOrder.creatorIdOfCustomer')

      // Loại 3, 4
      .leftJoin('revenueConsultants', 'revenueConsultants.consultorId', 'staffs.id')
      .leftJoin('bonusCommissions', 'bonusCommissions.id', 'staffs.id')

      .where('staffs.platformId', '=', platformId)
      .$if(staffIds && staffIds?.length > 0, (qb) => qb.where('staffs.id', 'in', staffIds))
      .$if(
        titleIds && titleIds?.length > 0,
        (qb) => qb.innerJoin('authServicesUsersCategories as userCategorieTitle', 'staffs.id', 'userCategorieTitle.userId')
          .where('userCategorieTitle.categoryId', 'in', titleIds),
      )
      .$if(
        branchIds && branchIds?.length > 0,
        (qb) => qb.innerJoin('authServicesUsersCategories as userCategorieBranch', 'staffs.id', 'userCategorieBranch.userId')
          .where('userCategorieBranch.categoryId', 'in', branchIds),
      )

      // Only count the distinct number of staff records
      .select(sql<number>`COUNT(DISTINCT staffs.id)`.as('totalCount'))
      .execute();
  }

  async getReportProductRepurchaseReminder(
    platformId: number,
    filter: FilterReportProductRepurchaseReminderParams,
    offset: number,
    limit: number,
  ) {
    return this.prismaService.reportServiceProductRepurchaseReminder.findMany({
      where: {
        platformId,
        ...(!!filter.branchIds && { branchId: { in: filter.branchIds } }),
        ...(!!filter.paymentDateFrom && !!filter.paymentDateTo && { lastPurchaseDate: { lte: filter.paymentDateTo, gte: filter.paymentDateFrom } }),
        ...(!!filter.calculationDateFrom && !!filter.calculationDateTo && { date: { lte: filter.calculationDateTo, gte: filter.calculationDateFrom } }),
      },
      take: limit,
      skip: offset,
      orderBy: [
        { date: 'desc' },
        { lastPurchaseDate: 'desc' },
      ],
    });
  }

  async calculateRevenueByDay(platformId: number, branchIds?: number[]) {
    const today = moment().tz(TIMEZONE_VN).clone().startOf('days')
      .toDate();
    const tomorrow = moment().tz(TIMEZONE_VN).add(1, 'days').clone()
      .startOf('days')
      .toDate();

    return this.prismaService.kysely
      .selectFrom('orderServicePayments')
      .innerJoin('orderServiceOrders', 'orderServiceOrders.id', 'orderServicePayments.orderId')
      .innerJoin('orderServiceCategories as paymentMethod', 'paymentMethod.id', 'orderServicePayments.paymentMethodId')
      .leftJoin('orderServiceCategories as branch', 'branch.id', 'orderServiceOrders.branchId')
      .where('orderServicePayments.createdAt', '>=', today)
      .where('orderServicePayments.createdAt', '<', tomorrow)
      .where('orderServiceOrders.platformId', '=', platformId)
      .where(sql<string>`CAST(order_service_orders.status AS TEXT)`, 'in', ['PAID', 'EXPORTED', 'REFUNDED', 'IMPORTED'])
      .where('paymentMethod.name', '!=', PAYMENT_METHODS.LOYALTY_POINT)
      .$if(!!branchIds && branchIds?.length > 0, (qb) => qb.where('orderServiceOrders.branchId', 'in', branchIds))
      .select([
        'orderServiceOrders.branchId',
        'branch.name as branchName',
        sql<number>`
          CAST(
            SUM(
              CASE 
              WHEN CAST(order_service_orders.order_type AS TEXT) = 'SO'
                     AND CAST(order_service_orders.status AS TEXT) IN ('PAID', 'EXPORTED')
                THEN order_service_payments.amount
                WHEN  CAST(order_service_orders.order_type AS TEXT) = 'SOR'
                     AND CAST(order_service_orders.status AS TEXT) IN ('REFUNDED', 'IMPORTED')
                THEN -order_service_payments.amount
                ELSE 0
              END
            ) AS BIGINT)
        `.as('totalAmount'),
      ])
      .groupBy(['orderServiceOrders.branchId', 'branch.name'])
      .execute();
  }

  async calculateCustomersByDay(platformId: number, branchIds?: number[]) {
    const today = moment().tz(TIMEZONE_VN).clone().startOf('days')
      .toDate();
    const tomorrow = moment().tz(TIMEZONE_VN).add(1, 'days').clone()
      .startOf('days')
      .toDate();

    return this.prismaService.kysely
      .with('customerOrders', (db) =>
        db.selectFrom('orderServiceOrders as oso1')
          .innerJoin('orderServicePayments as osp', 'osp.orderId', 'oso1.id')
          .where(
            (eb) => eb.exists(
              eb.selectFrom('orderServicePayments as osp_filter')
                .whereRef('osp_filter.orderId', '=', 'oso1.id')
                .where('osp_filter.createdAt', '>=', today)
                .where('osp_filter.createdAt', '<', tomorrow),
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
              WHERE prev.customer_id = oso1.customer_id 
              AND prev.created_at < ${today}
              LIMIT 1
              )`.as('isNew'),
          ])
          .where(sql<string>`CAST(oso1.order_type AS TEXT)`, '=', 'SO')
          .where(sql<string>`CAST(oso1.status AS TEXT)`, 'in', ['PAID', 'EXPORTED'])
          .where('oso1.platformId', '=', platformId)
          .groupBy(['oso1.customerId', 'oso1.branchId']))
      .selectFrom('customerOrders')
      .leftJoin('orderServiceCategories as branch', 'branch.id', 'customerOrders.branchId')
      .$if(!!branchIds && branchIds?.length > 0, (qb) => qb.where('customerOrders.branchId', 'in', branchIds))
      .select([
        'customerOrders.branchId',
        'branch.name as branchName',
        sql<number>`SUM(CASE WHEN is_new THEN 1 ELSE 0 END)`.as('newCustomerCount'),
        sql<number>`COUNT(DISTINCT customer_id) - SUM(CASE WHEN is_new THEN 1 ELSE 0 END)`.as('oldCustomerCount'),
      ])
      .groupBy(['customerOrders.branchId', 'branch.name'])
      .execute();
  }

  async getReportSummary(platformId: number, filter: { branchIds?: number[], from?: Date, to?: Date }) {
    return this.prismaService.kysely
      .selectFrom('reportServiceRevenueSummaries as rsrs')
      .where('rsrs.platformId', '=', platformId)
      .$if(!!filter.branchIds, (qb) => qb.where('rsrs.branchId', 'in', filter.branchIds))
      .$if(!!filter.from, (qb) => qb.where('rsrs.date', '>=', filter.from))
      .$if(!!filter.to, (qb) => qb.where('rsrs.date', '<=', filter.to))
      .select([
        'rsrs.branchId',
        'rsrs.branchName',
        sql<number>`SUM(rsrs.new_customer_count)`.as('newCustomerCount'),
        sql<number>`SUM(rsrs.old_customer_count)`.as('oldCustomerCount'),
        sql<number>`CAST(SUM(rsrs.amount) AS BIGINT)`.as('totalAmount'),
      ])
      .groupBy(['rsrs.branchId', 'rsrs.branchName'])
      .execute();
  }

  async getReportClinicUsageById(id: number) {
    return this.prismaService.reportServiceClinicUsage.findFirst({
      where: {
        id,
      },
    });
  }

  async updateReportClinicUsage(id: number, data: UpdateServiceUsageDto) {
    return this.prismaWriteService.reportServiceClinicUsage.update({
      where: { id },
      data,
    });
  }

  async viewReportStaffCommissionByOrderGroupStaff(platformId: number, filter: FilterStaffCommissionByOrderParams, limit: number, offset: number) {
    const acceptTitles = await this.getAcceptTitlesByReportCode(platformId, REPORT_TYPES.COMMISSION_STAFF_BY_ORDER_GROUP_STAFF.code);

    const {
      from, to, productIds, staffIds, branchIds, search,
    } = filter;

    return this.prismaService.kysely
      .selectFrom('reportServiceStaffOrderCommissions as c')
      .select([
        sql<string>`created_by_id`.as('createdById'),
        'createdByName',
        'createdByTitleName',
        'branchName',
        sql<string>`TO_CHAR(c.date_created_at::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh', 'DD/MM/YYYY')`.as('dateCreatedAt'),
        sql<number>`SUM(CASE WHEN c.order_type = 'SO' THEN c.commission_received ELSE 0 END)`.as('totalCommissionSO'),
        sql<number>`SUM(CASE WHEN c.order_type = 'SOR' THEN c.commission_received ELSE 0 END)`.as('totalCommissionSOR'),
        sql<number>`SUM(CASE WHEN c.order_type = 'SO' THEN c.commission_received ELSE 0 END) + SUM(CASE WHEN c.order_type = 'SOR' THEN c.commission_received ELSE 0 END)`.as('totalCommissionReceived'),
      ])
      .$if(!!from, (qb) => qb.where('c.dateCreatedAt', '>=', from))
      .$if(!!to, (qb) => qb.where('c.dateCreatedAt', '<=', to))
      .$if(productIds && productIds.length > 0, (qb) => qb.where('c.productId', 'in', productIds))
      .$if(staffIds && staffIds.length > 0, (qb) => qb.where('c.createdById', 'in', staffIds))
      .$if(acceptTitles && acceptTitles.length > 0, (qb) => qb.where('c.createdByTitleName', 'in', acceptTitles))
      .$if(branchIds && branchIds.length > 0, (qb) => qb.where('c.branchId', 'in', branchIds))
      .$if(!!search, (qb) =>
        qb.where((eb) =>
          eb.or([
            eb('c.customerName', 'ilike', `%${search}%`),
            ...((!Number.isNaN(Number(search)) && Number(search))
              ? [eb('c.customerId', '=', Number(search))]
              : []),
          ])))
      .groupBy([sql<string>`TO_CHAR(c.date_created_at::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh', 'DD/MM/YYYY')`, 'c.createdById', 'c.createdByName', 'c.createdByTitleName', 'c.branchName'])
      .orderBy(sql<string>`TO_CHAR(c.date_created_at::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh', 'DD/MM/YYYY')`, 'desc')
      .limit(limit)
      .offset(offset)
      .execute();
  }

  async viewReportRevenueVariation(platformId: number, filter: FilterReportRevenueVariationParams) {
    let query = this.prismaService.kysely
      .selectFrom('reportServiceRevenueSummaries as rsr')
      .where('rsr.platformId', '=', platformId);

    if (filter.branchIds?.length) {
      query = query.where('rsr.branchId', 'in', filter.branchIds);
    }
    if (filter.from) {
      query = query.where('rsr.date', '>=', filter.from);
    }
    if (filter.to) {
      query = query.where('rsr.date', '<', filter.to);
    }

    switch (filter.timeUnit) {
      case 'DAY':
        query = query
          .select([
            sql<string>`DATE_TRUNC('day', "date" AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Ho_Chi_Minh')`.as('startDate'),
            sql<string>`DATE_TRUNC('day', "date" AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Ho_Chi_Minh') + INTERVAL '1 day - 1 microsecond'`.as('endDate'),
            sql<number>`CAST(sum(amount) AS BIGINT)`.as('amount'),
          ])
          .groupBy(sql`DATE_TRUNC('day', "date" AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Ho_Chi_Minh')`)
          .orderBy(sql`DATE_TRUNC('day', "date" AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Ho_Chi_Minh')`);
        break;

      case 'WEEK':
        query = query
          .select([
            sql<string>`DATE_TRUNC('week', "date" AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Ho_Chi_Minh')`.as('startDate'),
            sql<string>`DATE_TRUNC('week', "date" AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Ho_Chi_Minh') + INTERVAL '7 days - 1 microsecond'`.as('endDate'),
            sql<number>`CAST(sum(amount) AS BIGINT)`.as('amount'),
          ])
          .groupBy(sql`DATE_TRUNC('week', "date" AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Ho_Chi_Minh')`)
          .orderBy(sql`DATE_TRUNC('week', "date" AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Ho_Chi_Minh')`);
        break;

      case 'MONTH':
        query = query
          .select([
            sql<string>`DATE_TRUNC('month', "date" AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Ho_Chi_Minh')`.as('startDate'),
            sql<string>`DATE_TRUNC('month', "date" AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Ho_Chi_Minh') + INTERVAL '1 month - 1 microsecond'`.as('endDate'),
            sql<number>`CAST(sum(amount) AS BIGINT)`.as('amount'),
          ])
          .groupBy(sql`DATE_TRUNC('month', "date" AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Ho_Chi_Minh')`)
          .orderBy(sql`DATE_TRUNC('month', "date" AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Ho_Chi_Minh')`);
        break;

      case 'QUARTER':
        query = query
          .select([
            sql<string>`DATE_TRUNC('quarter', "date" AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Ho_Chi_Minh')`.as('startDate'),
            sql<string>`DATE_TRUNC('quarter', "date" AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Ho_Chi_Minh') + INTERVAL '3 months - 1 microsecond'`.as('endDate'),
            sql<number>`CAST(sum(amount) AS BIGINT)`.as('amount'),
          ])
          .groupBy(sql`DATE_TRUNC('quarter', "date" AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Ho_Chi_Minh')`)
          .orderBy(sql`DATE_TRUNC('quarter', "date" AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Ho_Chi_Minh')`);
        break;

      case 'YEAR':
        query = query
          .select([
            sql<string>`DATE_TRUNC('year', "date" AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Ho_Chi_Minh')`.as('startDate'),
            sql<string>`DATE_TRUNC('year', "date" AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Ho_Chi_Minh') + INTERVAL '1 year - 1 microsecond'`.as('endDate'),
            sql<number>`CAST(sum(amount) AS BIGINT)`.as('amount'),
          ])
          .groupBy(sql`DATE_TRUNC('year', "date" AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Ho_Chi_Minh')`)
          .orderBy(sql`DATE_TRUNC('year', "date" AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Ho_Chi_Minh')`);
        break;

      default:
        query = query
          .select([
            sql<string>`DATE_TRUNC('day', "date" AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Ho_Chi_Minh')`.as('startDate'),
            sql<string>`DATE_TRUNC('day', "date" AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Ho_Chi_Minh') + INTERVAL '1 day - 1 microsecond'`.as('endDate'),
            sql<number>`CAST(sum(amount) AS BIGINT)`.as('amount'),
          ])
          .groupBy('rsr.date')
          .orderBy('rsr.date');
    }

    return query.execute();
  }

  async reportOrdersByBranchForAssignedStaff(platformId: number, filter: FilterReportOrdersByBranchForAssignedStaffParams) {
    const from = moment.tz(filter.from, TIMEZONE_VN).startOf('day').format('YYYY-MM-DD HH:mm:ss');
    const to = moment.tz(filter.to, TIMEZONE_VN).endOf('day').format('YYYY-MM-DD HH:mm:ss');

    const result = await this.prismaService.kysely.selectFrom('reportServiceOrdersByBranchForAssignedStaffs')
      .where('platformId', '=', platformId)
      .$if(!!filter.branchIds, (qb) => qb.where('branchId', 'in', filter.branchIds))
      .$if(!!filter.from, (qb) => qb.where('date', '>=', new Date(from)))
      .$if(!!filter.to, (qb) => qb.where('date', '<=', new Date(to)))
      .select([
        'assignedStaffId',
        'assignedStaffName',
        'branchId',
        'branchName',
        sql<number>`SUM(order_count)`.as('orderCount'),
      ])
      .groupBy(['assignedStaffId', 'assignedStaffName', 'branchId', 'branchName'])
      .orderBy('assignedStaffId', 'asc')
      .execute();

    return result;
  }

  async sumFirstOrderCommissions(filter: FilterReportFirstOrderCommissionsParams) {
    const {
      platformId, from, to, titleIds, staffIds, search,
    } = filter;

    return this.prismaService.reportServiceFirstOrderCommission.aggregate({
      where: {
        platformId,
        ...((!!from || !!to) && {
          orderPaidAt: {
            ...(from ? { gte: from } : {}),
            ...(to ? { lte: to } : {}),
          },
        }),
        ...(titleIds?.length > 0 ? { creatorTitleIdOfCustomer: { in: titleIds } } : {}),
        ...(staffIds?.length > 0 ? { creatorIdOfCustomer: { in: staffIds } } : {}),
        ...(!!search && {
          OR: [
            {
              customerName: { contains: search, mode: 'insensitive' },
            },
            ...(!Number.isNaN(Number(search)) ? [{ customerId: { equals: Number(search) } }] : []),
          ],
        }),
      },
      _sum: {
        totalCommissionAmount: true,
      },
    });
  }

  async getReportTypesByTitleIds(platformId: number, titleIds: number[]) {
    return this.prismaService.reportServiceCommissionTitle.findMany({
      where: {
        platformId,
        titleId: { in: titleIds },
      },
      include: {
        report: {
          select: {
            code: true,
          },
        },
      },
    });
  }

  // async findNewLeads(platformId: number, filter: FilterNewLeadsDto, limit: number, offset: number) {
  //   return this.prismaService.customerServiceCustomer.findMany({
  //     where: {
  //       createdAt: {
  //         gte: filter.from,
  //         lte: filter.to,
  //       },
  //       ...(filter.customerGroupId?.length > 0 ? { groupId: { in: filter.customerGroupId } } : {}),
  //       ...(filter.customerTierId?.length > 0 ? { tierId: { in: filter.customerTierId } } : {}),
  //       ...(filter.companySourceId?.length > 0 ? { companySourceId: { in: filter.companySourceId } } : {}),
  //       ...(filter.contactChannelId?.length > 0 ? { contactChannelId: { in: filter.contactChannelId } } : {}),
  //     },
  //     include: {
  //       group: {
  //         select: {
  //           name: true,
  //         },
  //       },
  //       tier: {
  //         select: {
  //           name: true,
  //         },
  //       },
  //       contactChannel: {
  //         select: {
  //           name: true,
  //         },
  //       },
  //       companySource: {
  //         select: {
  //           name: true,
  //         },
  //       },
  //       staffAssignments: {
  //         where: {
  //           isActive: true,
  //         },
  //         select: {
  //           staffName: true,
  //         },
  //       },
  //     },
  //     orderBy: {
  //       id: 'desc',
  //     },
  //     skip: offset,
  //     take: limit,
  //   });
  // }

  async findNewLeads(platformId: number, filter: FilterNewLeadsDto, limit: number, offset: number) {
    const {
      customerGroupId,
      customerTierId,
      contactChannelId,
      companySourceId,
      from,
      to,
    } = filter;

    let customerGroups: string[] = [];

    if (customerGroupId?.length) {
      customerGroups = (await this.getCategories(platformId, { ids: customerGroupId })).map((one) => one.name);
    }

    let customerTiers: string[] = [];

    if (customerTierId?.length) {
      customerTiers = (await this.getCustomerTiers(platformId, customerTierId)).map((one) => one.name);
    }

    let contactChannels: string[] = [];

    if (contactChannelId?.length) {
      contactChannels = (await this.getAutoCompleteOptionByIds(platformId, contactChannelId)).map((one) => one.name);
    }

    let companySources: string[] = [];

    if (companySourceId?.length) {
      companySources = (await this.getAutoCompleteOptionByIds(platformId, companySourceId)).map((one) => one.name);
    }

    return this.prismaService.reportServiceNewLead.findMany({
      where: {
        platformId,
        ...(!!customerGroupId?.length && { group: { in: customerGroups } }),
        ...(!!customerTierId?.length && { tier: { in: customerTiers } }),
        ...(!!contactChannelId?.length && { contactChannel: { in: contactChannels } }),
        ...(!!companySourceId?.length && { companySource: { in: companySources } }),
        ...((!!from || !!to) && {
          createdAt: {
            ...(!!from && { gte: from }),
            ...(!!to && { lte: to }),
          },
        }),
      },
      orderBy: { createdAt: 'asc' },
      skip: offset,
      take: limit,
    });
  }

  async getVisitCountByCustomerIds(customerIds: number[]) {
    return this.prismaService.clinicServiceVisit.groupBy({
      by: ['customerId'],
      _count: {
        id: true,
      },
      where: {
        customerId: { in: customerIds },
        isActive: true,
      },
    });
  }

  async reportWarehouseInventory(platformId: number, warehouseId: number, date: Date, offset: number, limit: number) {
    const startOfDay = moment(date).tz(TIMEZONE_VN).startOf('day').toDate();
    const endOfDay = moment(date).tz(TIMEZONE_VN).endOf('day').toDate();

    return this.prismaService.reportServiceWarehouseInventory.findMany({
      include: {
        transfers: {
          where: {
            isActive: true,
          },
        },
      },
      where: {
        // platformId,
        warehouseId,
        date: {
          gte: startOfDay,
          lte: endOfDay,
        },
        isActive: true,
      },
      orderBy: [
        { supplierId: 'desc' },
        { productSku: 'asc' },
      ],
      skip: offset,
      take: limit,
    });
  }

  async reportSummaryWarehouseInventory(platformId: number, filter: FilterSummaryWarehouseInventoryDto, offset: number, limit: number) {
    const { warehouseId, year, month } = filter;

    const monthStart = moment.tz({ year, month: month - 1, day: 1 }, TIMEZONE_VN).startOf('day').toDate();
    const monthEnd = moment.tz({ year, month: month - 1, day: 1 }, TIMEZONE_VN).add(1, 'month').startOf('day').toDate();

    return this.prismaService.kysely
      .with('monthlyData', (qb) =>
        qb.selectFrom('reportServiceWarehouseInventories')
          .select([
            'productSku',
            'productName',
            'supplierId',
            'brandName',
            'beginningQuantity',
            'totalQuantityImport',
            'totalQuantityExport',
            'date',
            sql<number>`ROW_NUMBER() OVER (
          PARTITION BY product_sku 
          ORDER BY date ASC
        )`.as('rn_first'),
            sql<number>`ROW_NUMBER() OVER (
          PARTITION BY product_sku 
          ORDER BY date DESC
        )`.as('rn_last'),
          ])
          .where('platformId', '=', platformId)
          .where('warehouseId', '=', warehouseId)
          .where('isActive', '=', true)
          .where('date', '>=', sql.lit(monthStart))
          .where('date', '<', sql.lit(monthEnd)))
      .with('aggregatedData', (qb) =>
        qb.selectFrom('monthlyData')
          .select([
            'productSku',
            sql<string>`MAX(CASE WHEN rn_first = 1 THEN product_name END)`.as('productName'),
            sql<number[]>`MAX(CASE WHEN rn_last = 1 THEN supplier_id END)`.as('supplierId'),
            sql<string>`MAX(CASE WHEN rn_last = 1 THEN brand_name END)`.as('brandName'),
            sql<number>`MAX(CASE WHEN rn_first = 1 THEN beginning_quantity END)`.as('beginningQuantity'),
            sql<Record<string, number>>`
        jsonb_object_agg(
          EXTRACT(DAY FROM date AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Ho_Chi_Minh')::text,
          total_quantity_import
        )`.as('importDate'),
            sql<Record<string, number>>`
        jsonb_object_agg(
          EXTRACT(DAY FROM date AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Ho_Chi_Minh')::text,
          total_quantity_export
        )`.as('exportDate'),
            sql<number>`CAST(SUM(total_quantity_import) AS BIGINT)`.as('totalQuantityImport'),
            sql<number>`CAST(SUM(total_quantity_export) AS BIGINT)`.as('totalQuantityExport'),
          ])
          .groupBy('productSku'))
      .selectFrom('aggregatedData')
      .select([
        'productSku',
        'productName',
        'supplierId',
        'brandName',
        'beginningQuantity',
        'importDate',
        'exportDate',
        'totalQuantityImport',
        'totalQuantityExport',
        sql<number>`CAST(
              COALESCE(beginning_quantity, 0) + 
              total_quantity_import - 
              total_quantity_export 
            AS BIGINT)`.as('endingQuantity'),
      ])
      .orderBy('supplierId', 'desc')
      .orderBy('productSku', 'asc')
      .limit(limit)
      .offset(offset)
      .execute();
  }

  async reportCustomerLateArrival(
    platformId: number,
    filter: FilterCustomerLateArrivalParams,
    offset: number,
    limit: number,
  ) {
    const query = await this.prismaService.$queryRaw(Prisma.sql`
      ${this.querySelectCustomerLateArrival()}
      WHERE ${this.reportCustomerLateArrivalWhereCondition(platformId, filter)}
      ORDER BY appointments.days_overdue
      OFFSET ${offset}
      LIMIT ${limit}
    `);

    return query;
  }

  async countCustomerLateArrival(
    platformId: number,
    filter: FilterCustomerLateArrivalParams,
  ) {
    const query = await this.prismaService.$queryRaw(Prisma.sql`
      WITH latest_call_logs AS (
        SELECT DISTINCT ON (receiver_id) *
        FROM call_service_call_logs
        WHERE is_active = true
        ORDER BY receiver_id, id DESC
      )
      SELECT COUNT(DISTINCT appointments.customer_id) as count
      FROM mv_customer_late_arrival appointments
      LEFT JOIN latest_call_logs call_logs 
        ON call_logs.receiver_id = appointments.customer_id
      LEFT JOIN call_service_call_results call_results 
        ON call_logs.result_id = call_results.id
      WHERE ${this.reportCustomerLateArrivalWhereCondition(platformId, filter)}
    `);

    return query[0].count;
  }

  async reportCustomerLateArrivalByCustomerId(platformId: number, customerId: number) {
    const baseQuery = this.querySelectCustomerLateArrival();

    const query = await this.prismaService.$queryRaw(Prisma.sql`
      ${baseQuery}
      WHERE appointments.platform_id = ${platformId}
      AND appointments.customer_id = ${customerId}
    `);

    return query;
  }

  private querySelectCustomerLateArrival() {
    return Prisma.sql`
     SELECT 
        appointments.*,
        call_logs.caller_name as last_call_caller,
        call_logs.note as last_call_note,
        call_logs.created_at as last_call_date,
        call_results.name as last_call_result,
        call_results.id as last_call_result_id,
        reasons.id as reason_id,
        reasons.name as reason_name,
        bases.id as basis_id,
        bases.name as basis_name,
        customers.name as customer_name,
        customers.avatar_url as customer_avatar_url
      FROM mv_customer_late_arrival appointments
      LEFT JOIN LATERAL (
        SELECT *
        FROM call_service_call_logs call_logs
        WHERE call_logs.receiver_id = appointments.customer_id
          AND call_logs.is_active = true
        ORDER BY call_logs.created_at DESC
        LIMIT 1
      ) call_logs ON true
      LEFT JOIN report_service_customer_attrition_reasons customer_reasons 
        ON customer_reasons.customer_id = appointments.customer_id AND customer_reasons.is_active = true
      LEFT JOIN report_service_attrition_reasons reasons 
        ON reasons.id = customer_reasons.reason_id
      LEFT JOIN report_service_customer_attrition_bases customer_bases 
        ON customer_bases.customer_id = appointments.customer_id AND customer_bases.is_active = true
      LEFT JOIN report_service_attrition_bases bases 
        ON bases.id = customer_bases.basis_id
      LEFT JOIN call_service_call_results call_results 
        ON call_logs.result_id = call_results.id
      LEFT JOIN customer_service_customers customers
        ON customers.id = appointments.customer_id
    `;
  }

  private reportCustomerLateArrivalWhereCondition(
    platformId: number,
    filter: FilterCustomerLateArrivalParams,
  ) {
    const {
      branchIds,
      staffIds,
      resultIds,
      hasDoctor,
      stages,
      from,
      to,
      minDaysOverdue,
      maxDaysOverdue,
      search,
    } = filter;

    return Prisma.sql`
      appointments.platform_id = ${platformId}
      ${branchIds && branchIds.length ? Prisma.sql`AND appointments.branch_id in (${Prisma.join(branchIds)})` : Prisma.empty}
      ${staffIds && staffIds.length ? Prisma.sql`AND appointments.staff_id in (${Prisma.join(staffIds)})` : Prisma.empty}
      ${resultIds && resultIds.length ? Prisma.sql`AND call_results.id in (${Prisma.join(resultIds)})` : Prisma.empty}
      ${stages && stages.length ? Prisma.sql`AND appointments.stage_name in (${Prisma.join(stages)})` : Prisma.empty}
      ${hasDoctor === true ? Prisma.sql`AND appointments.has_doctor = true` : Prisma.empty}
      ${hasDoctor === false ? Prisma.sql`AND appointments.has_doctor = false` : Prisma.empty}
      ${from ? Prisma.sql`AND appointments.appointment_date >= ${moment(from).tz(TIMEZONE_VN).startOf('day').toDate()}` : Prisma.empty}
      ${to ? Prisma.sql`AND appointments.appointment_date <= ${moment(to).tz(TIMEZONE_VN).endOf('day').toDate()}` : Prisma.empty}
      ${minDaysOverdue ? Prisma.sql`AND appointments.days_overdue >= ${minDaysOverdue}` : Prisma.empty}
      ${maxDaysOverdue ? Prisma.sql`AND appointments.days_overdue <= ${maxDaysOverdue}` : Prisma.empty}
      ${search ? Prisma.sql`AND (appointments.customer_name ILIKE ${`%${search}%`} 
      OR appointments.customer_phone ILIKE ${`%${search}%`} ${!Number.isNaN(Number(search)) ? Prisma.sql`OR appointments.customer_id = ${Number(search)}` : Prisma.empty
        })` : Prisma.empty}
    `;
  }

  async getAttritionReasons(platformId: number) {
    return this.prismaService.reportServiceAttritionReason.findMany({
      where: {
        platformId,
      },
    });
  }

  async getAttritionReason(platformId: number, id: number) {
    return this.prismaService.reportServiceAttritionReason.findUnique({
      where: {
        platformId,
        id,
      },
    });
  }

  async getCustomerAttritionReason(platformId: number, customerId: number) {
    return this.prismaService.reportServiceCustomerAttritionReason.findFirst({
      where: {
        platformId,
        customerId,
      },
    });
  }

  async getAttritionBases(platformId: number) {
    return this.prismaService.reportServiceAttritionBasis.findMany({
      where: {
        platformId,
      },
    });
  }

  async getAttritionBase(platformId: number, id: number) {
    return this.prismaService.reportServiceAttritionBasis.findUnique({
      where: {
        platformId,
        id,
      },
    });
  }

  async getCustomerAttritionBasis(platformId: number, customerId: number) {
    return this.prismaService.reportServiceCustomerAttritionBasis.findFirst({
      where: {
        platformId,
        customerId,
      },
    });
  }

  async createAttritionReason(data: Prisma.ReportServiceCustomerAttritionReasonUncheckedCreateInput) {
    return this.prismaWriteService.reportServiceCustomerAttritionReason.create({
      data,
    });
  }

  async updateAttritionReason(id: number, data: Prisma.ReportServiceCustomerAttritionReasonUncheckedUpdateInput) {
    return this.prismaWriteService.reportServiceCustomerAttritionReason.update({
      where: {
        id,
      },
      data,
    });
  }

  async createAttritionBasis(data: Prisma.ReportServiceCustomerAttritionBasisUncheckedCreateInput) {
    return this.prismaWriteService.reportServiceCustomerAttritionBasis.create({
      data,
    });
  }

  async updateAttritionBasis(id: number, data: Prisma.ReportServiceCustomerAttritionBasisUncheckedUpdateInput) {
    return this.prismaWriteService.reportServiceCustomerAttritionBasis.update({
      where: {
        id,
      },
      data,
    });
  }

  async getClinicCapacityByDate(
    platformId: number,
    branchId: number,
    titleId: number,
    date: Date,
  ) {
    const dateInTimezone = moment(date).tz(TIMEZONE_VN).format('YYYY-MM-DD');

    const rows = await this.prismaService.kysely
      .selectFrom('scheduleServiceSchedules as schedules')
      .innerJoin('scheduleServiceShifts as shifts', 'schedules.shiftId', 'shifts.id')
      .innerJoin('authServiceUsers as u', (join) =>
        join.onRef('u.id', '=', 'schedules.staffId').on('u.isActive', '=', true))
      .where('schedules.platformId', '=', platformId)
      .where('schedules.branchId', '=', branchId)
      .where('schedules.titleId', '=', titleId)
      .where('schedules.isBookable', '=', true)
      .where('schedules.isActive', '=', true)
      .where(sql<boolean>`to_char(schedules.date, 'YYYY-MM-DD') = ${dateInTimezone} `)
      .select((eb) => [
        sql<number>`DATE_PART('hour', shifts."start"):: int`.as('hourBlock'),
        eb.fn.sum(
          sql<number>`
COALESCE(u.max_customer_per_hour, 0)
  * (EXTRACT(EPOCH FROM(shifts."end" - shifts."start")) / 3600)
    `,
        ).as('capacity'),
      ])
      .groupBy([sql`DATE_PART('hour', shifts."start"):: int`])
      .execute();

    return rows.map((row) => ({
      hourBlock: row.hourBlock,
      capacity: Number(row.capacity || 0),
    }));
  }

  async getClinicBookedAppointmentsByDate(
    platformId: number,
    branchId: number,
    titleId: number,
    date: Date,
  ) {
    const startOfDay = moment(date).tz(TIMEZONE_VN).startOf('day');
    const endOfDay = startOfDay.clone().add(1, 'day');
    const DEFAULT_QUANTITY = 1;

    const rows = await this.prismaService.kysely
      .selectFrom('scheduleServiceAppointments as ssa')
      .innerJoin('scheduleServiceShifts as shifts', 'ssa.shiftId', 'shifts.id')
      .innerJoin('categoryServiceProductServiceTitles as cspt', (join) =>
        join
          .onRef('cspt.productServiceId', '=', 'ssa.productServiceId')
          .on('cspt.titleId', '=', titleId)
          .on('cspt.isActive', '=', true))
      .leftJoin('categoryServiceProductServiceVisitTypes as cspvt', (join) =>
        join
          .onRef('cspvt.productServiceId', '=', 'ssa.productServiceId')
          .onRef('cspvt.titleId', '=', 'cspt.titleId')
          .onRef('cspvt.visitType', '=', 'ssa.visitType')
          .on('cspvt.branchId', '=', branchId)
          .on('cspvt.isActive', '=', true))
      .leftJoin('scheduleServiceAppointmentStatus as status', 'status.id', 'ssa.statusId')
      .where('ssa.platformId', '=', platformId)
      .where('ssa.branchId', '=', branchId)
      .where('ssa.isActive', '=', true)
      .where('ssa.parentId', 'is', null)
      .where('ssa.visitType', 'is not', null)
      .where('ssa.date', '>=', startOfDay.toDate())
      .where('ssa.date', '<', endOfDay.toDate())
      // Exclude canceled appointments
      .where((eb) =>
        eb.or([
          eb('status.name', 'is', null),
          eb('status.name', '!=', AppointmentStatusNames.CANCELED),
        ]))
      .select((eb) => [
        sql<number>`DATE_PART('hour', shifts."start"):: int`.as('hourBlock'),
        eb.fn.sum(sql<number>`COALESCE(cspvt.quantity, ${DEFAULT_QUANTITY})`).as('booked'),
      ])
      .groupBy([sql`DATE_PART('hour', shifts."start"):: int`])
      .execute();

    return rows.map((row) => ({
      hourBlock: row.hourBlock,
      booked: Number(row.booked || 0),
    }));
  }

  async getClinicCapacityHistoryByDates(
    platformId: number,
    branchId: number,
    titleId: number,
    historyDates: Date[],
  ) {
    if (!historyDates.length) {
      return [];
    }

    const DEFAULT_QUANTITY = 1;
    const historyDateRanges = historyDates.map((historyDate) => {
      const startOfDay = moment(historyDate).tz(TIMEZONE_VN).startOf('day');
      return {
        start: startOfDay.toDate(),
        end: startOfDay.clone().add(1, 'day').toDate(),
      };
    });
    const historyDays = historyDateRanges.length;

    const rows = await this.prismaService.kysely
      .selectFrom('clinicServiceVisits as csv')
      .innerJoin('categoryServiceProductServiceTitles as cspt', (join) =>
        join
          .onRef('cspt.productServiceId', '=', 'csv.productServiceId')
          .on('cspt.titleId', '=', titleId)
          .on('cspt.isActive', '=', true))
      .leftJoin('categoryServiceProductServiceVisitTypes as cspvt', (join) =>
        join
          .onRef('cspvt.productServiceId', '=', 'csv.productServiceId')
          .onRef('cspvt.titleId', '=', 'cspt.titleId')
          .onRef('cspvt.visitType', '=', 'csv.visitType')
          .on('cspvt.branchId', '=', branchId)
          .on('cspvt.isActive', '=', true))
      .where('csv.platformId', '=', platformId)
      .where('csv.branchId', '=', branchId)
      .where('csv.isActive', '=', true)
      .where('csv.visitType', 'is not', null)
      .where((eb) => {
        if (historyDateRanges.length === 1) {
          const [{ start, end }] = historyDateRanges;
          return eb.and([
            eb('csv.createdAt', '>=', start),
            eb('csv.createdAt', '<', end),
          ]);
        }

        return eb.or(
          historyDateRanges.map(({ start, end }) =>
            eb.and([
              eb('csv.createdAt', '>=', start),
              eb('csv.createdAt', '<', end),
            ])),
        );
      })
      .select([
        sql<number>`DATE_PART('hour', csv.created_at:: timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh'):: int`.as('hourBlock'),
        sql<number>`SUM(COALESCE(cspvt.quantity, ${DEFAULT_QUANTITY}))::numeric / ${historyDays}`.as('avgQuantity'),
      ])
      .groupBy([sql`DATE_PART('hour', csv.created_at:: timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh'):: int`])
      .execute();

    return rows.map((row) => ({
      hourBlock: row.hourBlock,
      history: Number(row.avgQuantity || 0),
    }));
  }

  async getClinicServedCustomersByDate(
    platformId: number,
    branchId: number,
    titleId: number,
    date: Date,
  ) {
    const startOfDay = moment(date).tz(TIMEZONE_VN).startOf('day');
    const endOfDay = startOfDay.clone().add(1, 'day');
    const DEFAULT_QUANTITY = 1;

    const rows = await this.prismaService.kysely
      .selectFrom('clinicServiceVisits as csv')
      .innerJoin('categoryServiceProductServiceTitles as cspt', (join) =>
        join
          .onRef('cspt.productServiceId', '=', 'csv.productServiceId')
          .on('cspt.titleId', '=', titleId)
          .on('cspt.isActive', '=', true))
      .leftJoin('categoryServiceProductServiceVisitTypes as cspvt', (join) =>
        join
          .onRef('cspvt.productServiceId', '=', 'csv.productServiceId')
          .onRef('cspvt.titleId', '=', 'cspt.titleId')
          .onRef('cspvt.visitType', '=', 'csv.visitType')
          .on('cspvt.branchId', '=', branchId)
          .on('cspvt.isActive', '=', true))
      .where('csv.platformId', '=', platformId)
      .where('csv.branchId', '=', branchId)
      .where('csv.isActive', '=', true)
      .where('csv.visitType', 'is not', null)
      .where('csv.createdAt', '>=', startOfDay.toDate())
      .where('csv.createdAt', '<', endOfDay.toDate())
      .select((eb) => [
        sql<number>`DATE_PART('hour', csv.created_at:: timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh'):: int`.as('hourBlock'),
        eb.fn.sum(sql<number>`COALESCE(cspvt.quantity, ${DEFAULT_QUANTITY})`).as('served'),
      ])
      .groupBy([sql`DATE_PART('hour', csv.created_at:: timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh'):: int`])
      .execute();

    return rows.map((row) => ({
      hourBlock: row.hourBlock,
      served: Number(row.served || 0),
    }));
  }

  async getClinicVisitsByAppointmentByDate(
    platformId: number,
    branchId: number,
    date: Date,
  ) {
    const startOfDay = moment(date).tz(TIMEZONE_VN).startOf('day');
    const endOfDay = startOfDay.clone().add(1, 'day');

    const rows = await this.prismaService.kysely
      .selectFrom('clinicServiceVisits as visits')
      .where('visits.platformId', '=', platformId)
      .where('visits.branchId', '=', branchId)
      .where('visits.isActive', '=', true)
      .where('visits.createdAt', '>=', startOfDay.toDate())
      .where('visits.createdAt', '<', endOfDay.toDate())
      .select((eb) => [
        sql<number>`DATE_PART('hour', visits.created_at:: timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh'):: int`.as('hourBlock'),
        eb.fn.sum(sql<number>`CASE WHEN visits.reference_code IS NOT NULL THEN 1 ELSE 0 END`).as('booked'),
        eb.fn.sum(sql<number>`CASE WHEN visits.reference_code IS NULL THEN 1 ELSE 0 END`).as('notBooked'),
      ])
      .groupBy([sql`DATE_PART('hour', visits.created_at:: timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh'):: int`])
      .execute();

    return rows.map((row) => ({
      hourBlock: row.hourBlock,
      booked: Number(row.booked || 0),
      notBooked: Number(row.notBooked || 0),
    }));
  }

  async getClinicScheduledAppointmentsByDate(
    platformId: number,
    branchId: number,
    date: Date,
  ) {
    const startOfDay = moment(date).tz(TIMEZONE_VN).startOf('day');
    const endOfDay = startOfDay.clone().add(1, 'day');

    const rows = await this.prismaService.kysely
      .selectFrom('scheduleServiceAppointments as ssa')
      .innerJoin('scheduleServiceShifts as shifts', 'ssa.shiftId', 'shifts.id')
      .leftJoin('scheduleServiceAppointmentStatus as status', 'status.id', 'ssa.statusId')
      .where('ssa.platformId', '=', platformId)
      .where('ssa.branchId', '=', branchId)
      .where('ssa.isActive', '=', true)
      .where('ssa.parentId', 'is', null)
      .where('ssa.date', '>=', startOfDay.toDate())
      .where('ssa.date', '<', endOfDay.toDate())
      .where((eb) =>
        eb.or([
          eb('status.name', 'is', null),
          eb('status.name', '!=', AppointmentStatusNames.CANCELED),
        ]))
      .select((eb) => [
        sql<number>`DATE_PART('hour', shifts."start"):: int`.as('hourBlock'),
        eb.fn.count<number>('ssa.id').as('scheduled'),
      ])
      .groupBy([sql`DATE_PART('hour', shifts."start"):: int`])
      .execute();

    return rows.map((row) => ({
      hourBlock: row.hourBlock,
      scheduled: Number(row.scheduled || 0),
    }));
  }

  async getMaxRemainingCapacityByProductService(
    platformId: number,
    branchId: number,
    date: Date,
  ) {
    const dateInTimezone = moment(date).tz(TIMEZONE_VN).format('YYYY-MM-DD');
    const startOfDay = moment(date).tz(TIMEZONE_VN).startOf('day');
    const endOfDay = startOfDay.clone().add(1, 'day');
    const DEFAULT_QUANTITY = 1;

    const rows = await this.prismaService.kysely
      // Step 1: Calculate consumed capacity by title (from visits)
      .with('consumedCapacityByTitle', (qb) => qb
        .selectFrom('clinicServiceVisits as csv')
        .innerJoin('categoryServiceProductServiceTitles as cspt', (join) =>
          join
            .onRef('cspt.productServiceId', '=', 'csv.productServiceId')
            .on('cspt.isActive', '=', true))
        .leftJoin('categoryServiceProductServiceVisitTypes as cspvt', (join) =>
          join
            .onRef('cspvt.productServiceId', '=', 'csv.productServiceId')
            .onRef('cspvt.titleId', '=', 'cspt.titleId')
            .onRef('cspvt.visitType', '=', 'csv.visitType')
            .on('cspvt.branchId', '=', branchId)
            .on('cspvt.isActive', '=', true))
        .where('csv.platformId', '=', platformId)
        .where('csv.branchId', '=', branchId)
        .where('csv.isActive', '=', true)
        .where('csv.visitType', 'is not', null)
        .where('csv.createdAt', '>=', startOfDay.toDate())
        .where('csv.createdAt', '<', endOfDay.toDate())
        .where('cspt.platformId', '=', platformId)
        .select((eb) => [
          'cspt.titleId',
          sql<number>`DATE_PART('hour', csv.created_at:: timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh'):: int`.as('hourBlock'),
          eb.fn.sum(sql<number>`COALESCE(cspvt.quantity, ${DEFAULT_QUANTITY})`).as('consumedCapacity'),
        ])
        .groupBy([
          'cspt.titleId',
          sql`DATE_PART('hour', csv.created_at:: timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh'):: int`,
        ]))
      // Step 2: Calculate total capacity by title (from schedules)
      .with('totalCapacityByTitle', (qb) => qb
        .selectFrom('scheduleServiceSchedules as schedules')
        .innerJoin('scheduleServiceShifts as shifts', 'schedules.shiftId', 'shifts.id')
        .innerJoin('authServiceUsers as u', (join) =>
          join
            .onRef('u.id', '=', 'schedules.staffId')
            .on('u.isActive', '=', true))
        .where('schedules.platformId', '=', platformId)
        .where('schedules.branchId', '=', branchId)
        .where('schedules.isBookable', '=', true)
        .where('schedules.isActive', '=', true)
        .where(sql<boolean>`to_char(schedules.date, 'YYYY-MM-DD') = ${dateInTimezone} `)
        .select((eb) => [
          'schedules.titleId',
          sql<number>`DATE_PART('hour', shifts."start"):: int`.as('hourBlock'),
          eb.fn.sum(
            sql<number>`
COALESCE(u.max_customer_per_hour, 0)
  * (EXTRACT(EPOCH FROM(shifts."end" - shifts."start")) / 3600)
    `,
          ).as('totalCapacity'),
        ])
        .groupBy([
          'schedules.titleId',
          sql`DATE_PART('hour', shifts."start"):: int`,
        ]))
      // Step 3: Calculate remaining capacity by title
      .with('remainingCapacityByTitle', (qb) => qb
        .selectFrom('totalCapacityByTitle')
        .leftJoin('consumedCapacityByTitle', (join) =>
          join
            .onRef('consumedCapacityByTitle.titleId', '=', 'totalCapacityByTitle.titleId')
            .onRef('consumedCapacityByTitle.hourBlock', '=', 'totalCapacityByTitle.hourBlock'))
        .select([
          'totalCapacityByTitle.titleId',
          'totalCapacityByTitle.hourBlock',
          'totalCapacityByTitle.totalCapacity',
          sql<number>`COALESCE("consumed_capacity_by_title"."consumed_capacity", 0)`.as('consumedCapacity'),
          sql<number>`"total_capacity_by_title"."total_capacity" - COALESCE("consumed_capacity_by_title"."consumed_capacity", 0)`.as('remainingCapacity'),
        ]))
      // Step 4: Get product services and their required titles
      .with('productServiceRequiredTitles', (qb) => qb
        .selectFrom('categoryServiceCategories as productService')
        .innerJoin('categoryServiceProductServiceTitles as cspt', (join) =>
          join
            .onRef('cspt.productServiceId', '=', 'productService.id')
            .on('cspt.isActive', '=', true))
        .where('productService.platformId', '=', platformId)
        .where(sql<string>`"product_service"."category_type"::TEXT`, '=', CategoryType.product_service)
        .where('productService.isActive', '=', true)
        .where('cspt.platformId', '=', platformId)
        .select([
          'productService.id as productServiceId',
          'cspt.titleId',
        ]))
      // Step 5: Calculate remaining capacity by product service (MIN of required titles - bottleneck)
      .selectFrom('productServiceRequiredTitles')
      .innerJoin('remainingCapacityByTitle', (join) =>
        join
          .onRef('remainingCapacityByTitle.titleId', '=', 'productServiceRequiredTitles.titleId'))
      .select((eb) => [
        'productServiceRequiredTitles.productServiceId',
        'remainingCapacityByTitle.hourBlock',
        eb.fn.min('remainingCapacityByTitle.remainingCapacity').as('remainingCapacity'),
      ])
      .groupBy([
        'productServiceRequiredTitles.productServiceId',
        'remainingCapacityByTitle.hourBlock',
      ])
      .execute();

    return rows.map((row) => ({
      productServiceId: row.productServiceId,
      hourBlock: row.hourBlock,
      remainingCapacity: Number(row.remainingCapacity || 0),
    }));
  }

  async getProductServicePercentagesByHourBlock(
    platformId: number,
    branchId: number,
    historyDates: Date[],
  ) {
    if (!historyDates.length) {
      return [];
    }

    const historyDateRanges = historyDates.map((historyDate) => {
      const startOfDay = moment(historyDate).tz(TIMEZONE_VN).startOf('day');
      return {
        start: startOfDay.toDate(),
        end: startOfDay.clone().add(1, 'day').toDate(),
      };
    });

    const rows = await this.prismaService.kysely
      .with('visitStats', (qb) => qb
        .selectFrom('clinicServiceVisits as csv')
        .where('csv.platformId', '=', platformId)
        .where('csv.branchId', '=', branchId)
        .where('csv.isActive', '=', true)
        .where((eb) => {
          if (historyDateRanges.length === 1) {
            const [{ start, end }] = historyDateRanges;
            return eb.and([
              eb('csv.createdAt', '>=', start),
              eb('csv.createdAt', '<', end),
            ]);
          }

          return eb.or(
            historyDateRanges.map(({ start, end }) =>
              eb.and([
                eb('csv.createdAt', '>=', start),
                eb('csv.createdAt', '<', end),
              ])),
          );
        })
        .select((eb) => [
          'csv.productServiceId',
          sql<number>`DATE_PART('hour', csv.created_at::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh')::int`.as('hourBlock'),
          eb.fn.count<number>('csv.id').as('visitCount'),
        ])
        .groupBy([
          'csv.productServiceId',
          sql`DATE_PART('hour', csv.created_at::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh')::int`,
        ]))
      .with('totalByHour', (qb) => qb
        .selectFrom('visitStats')
        .select((eb) => [
          'visitStats.hourBlock',
          eb.fn.sum<number>('visitStats.visitCount').as('totalVisits'),
        ])
        .groupBy('visitStats.hourBlock'))
      .selectFrom('visitStats')
      .innerJoin('totalByHour', (join) =>
        join.onRef('totalByHour.hourBlock', '=', 'visitStats.hourBlock'))
      .select((eb) => [
        'visitStats.productServiceId',
        'visitStats.hourBlock',
        'visitStats.visitCount',
        'totalByHour.totalVisits',
      ])
      .execute();

    return rows.map((row) => ({
      hourBlock: row.hourBlock,
      productServiceId: row.productServiceId,
      percentage: row.totalVisits ? Number(row.visitCount || 0) / Number(row.totalVisits || 0) : 0,
    }));
  }

  async getRemainingCapacityByTitleAndHourBlock(
    platformId: number,
    branchId: number,
    date: Date,
  ) {
    const dateInTimezone = moment(date).tz(TIMEZONE_VN).format('YYYY-MM-DD');
    const startOfDay = moment(date).tz(TIMEZONE_VN).startOf('day');
    const endOfDay = startOfDay.clone().add(1, 'day');
    const DEFAULT_QUANTITY = 1;

    const rows = await this.prismaService.kysely
      .with('consumedCapacityByTitle', (qb) => qb
        .selectFrom('clinicServiceVisits as csv')
        .innerJoin('categoryServiceProductServiceTitles as cspt', (join) =>
          join
            .onRef('cspt.productServiceId', '=', 'csv.productServiceId')
            .on('cspt.isActive', '=', true))
        .leftJoin('categoryServiceProductServiceVisitTypes as cspvt', (join) =>
          join
            .onRef('cspvt.productServiceId', '=', 'csv.productServiceId')
            .onRef('cspvt.titleId', '=', 'cspt.titleId')
            .onRef('cspvt.visitType', '=', 'csv.visitType')
            .on('cspvt.branchId', '=', branchId)
            .on('cspvt.isActive', '=', true))
        .where('csv.platformId', '=', platformId)
        .where('csv.branchId', '=', branchId)
        .where('csv.isActive', '=', true)
        .where('csv.visitType', 'is not', null)
        .where('csv.createdAt', '>=', startOfDay.toDate())
        .where('csv.createdAt', '<', endOfDay.toDate())
        .where('cspt.platformId', '=', platformId)
        .select((eb) => [
          'cspt.titleId',
          sql<number>`DATE_PART('hour', csv.created_at::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh')::int`.as('hourBlock'),
          eb.fn.sum(sql<number>`COALESCE(cspvt.quantity, ${DEFAULT_QUANTITY})`).as('consumedCapacity'),
        ])
        .groupBy([
          'cspt.titleId',
          sql`DATE_PART('hour', csv.created_at::timestamptz AT TIME ZONE 'Asia/Ho_Chi_Minh')::int`,
        ]))
      .with('totalCapacityByTitle', (qb) => qb
        .selectFrom('scheduleServiceSchedules as schedules')
        .innerJoin('scheduleServiceShifts as shifts', 'schedules.shiftId', 'shifts.id')
        .innerJoin('authServiceUsers as u', (join) =>
          join
            .onRef('u.id', '=', 'schedules.staffId')
            .on('u.isActive', '=', true))
        .where('schedules.platformId', '=', platformId)
        .where('schedules.branchId', '=', branchId)
        .where('schedules.isBookable', '=', true)
        .where('schedules.isActive', '=', true)
        .where(sql<boolean>`to_char(schedules.date, 'YYYY-MM-DD') = ${dateInTimezone} `)
        .select((eb) => [
          'schedules.titleId',
          sql<number>`DATE_PART('hour', shifts."start")::int`.as('hourBlock'),
          eb.fn.sum(
            sql<number>`
COALESCE(u.max_customer_per_hour, 0)
  * (EXTRACT(EPOCH FROM(shifts."end" - shifts."start")) / 3600)
    `,
          ).as('totalCapacity'),
        ])
        .groupBy([
          'schedules.titleId',
          sql`DATE_PART('hour', shifts."start")::int`,
        ]))
      .selectFrom('totalCapacityByTitle')
      .leftJoin('consumedCapacityByTitle', (join) =>
        join
          .onRef('consumedCapacityByTitle.titleId', '=', 'totalCapacityByTitle.titleId')
          .onRef('consumedCapacityByTitle.hourBlock', '=', 'totalCapacityByTitle.hourBlock'))
      .select([
        'totalCapacityByTitle.titleId',
        'totalCapacityByTitle.hourBlock',
        'totalCapacityByTitle.totalCapacity',
        sql<number>`COALESCE("consumed_capacity_by_title"."consumed_capacity", 0)`.as('consumedCapacity'),
        sql<number>`"total_capacity_by_title"."total_capacity" - COALESCE("consumed_capacity_by_title"."consumed_capacity", 0)`.as('remainingCapacity'),
      ])
      .execute();

    return rows.map((row) => ({
      hourBlock: row.hourBlock,
      titleId: row.titleId,
      remainingCapacity: Number(row.remainingCapacity || 0),
    }));
  }

  async getQuantityByTitleAndProductService(
    platformId: number,
    branchId: number,
    productServiceIds: number[],
  ) {
    if (!productServiceIds.length) {
      return [];
    }

    const rows = await this.prismaService.kysely
      .selectFrom('categoryServiceProductServiceVisitTypes as cspvt')
      .where('cspvt.platformId', '=', platformId)
      .where((eb) => eb.or([
        eb('cspvt.branchId', '=', branchId),
        eb('cspvt.branchId', 'is', null),
      ]))
      .where('cspvt.productServiceId', 'in', productServiceIds)
      .where('cspvt.isActive', '=', true)
      .select((eb) => [
        'cspvt.productServiceId',
        'cspvt.titleId',
        eb.fn.max<number>('cspvt.quantity').as('quantity'),
      ])
      .groupBy(['cspvt.productServiceId', 'cspvt.titleId'])
      .execute();

    return rows.map((row) => ({
      productServiceId: row.productServiceId,
      titleId: row.titleId,
      quantity: Number(row.quantity || 1),
    }));
  }
}
