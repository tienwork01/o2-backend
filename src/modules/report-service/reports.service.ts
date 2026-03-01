import {
  Errors, ExportTypeNames, ImportTypeNames, NEW_MEDICAL_EXAMINATION_BOOK_LOGIC_EFFECTIVE_DATE, PRODUCT_GROUPS, REPORT_TYPES,
  WAREHOUSE_ORDER_NAMES,
} from '@n-constants';
import {
  APPOINTMENT_MAPPING, ARRIVAL_TIME_LIST, CHECKUP_MAPPING_V1, CHECKUP_MAPPING_V2, CLINIC_MAPPING, CLINIC_STAFF_MAPPING, CLINIC_STAFF_REPORT_MAPPING, COMMISSION_REVENUE_CONSULTANT_MAPPING,
  CUSTOMER_BY_CHANNEL_MAPPING,
  EXPORT_CUSTOMER_LATE_ARRIVAL_MAPPING,
  EXPORT_SUMMARY_WAREHOUSE_INVENTORY_MAPPING,
  EXPORT_TRANSACTION_MAPPING,
  FIRST_ORDER_COMMISSION_MAPPING,
  FIRST_VIP_PURCHASE,
  GENERAL_PHARMACIST,
  GENERAL_SALE,
  IMPORT_TRANSACTION_MAPPING,
  KIOSK_VIET_EXPORT,
  KIOSK_VIET_NEW_CUSTOMERS,
  NEWLY_REFERRED_CUSTOMERS_MAPPING,
  ORDER_STATUSES, OUTPATIENT_MAPPING, PRESCRIPTION_MAPPING, PRODUCT_MAPPING,
  PRODUCT_REPURCHASE_REMINDER_MAPPING,
  REPEATE_VIP_PURCHASE,
  REPORT_ARRIVAL_TIME_MAPPING,
  REVENUE_BY_PAYMENT_MAPPING,
  SERVED_STAFF_MAPPING, STAFF_COMMISSION_BY_ORDER_GROUP_PRODUCT_MAPPING, STAFF_COMMISSION_BY_ORDER_GROUP_STAFF_MAPPING, STAFF_COMMISSION_BY_ORDER_MAPPING,
  VIEW_CLINIC_MAPPING,
} from '@n-constants/mapping.constant';
import { PrismaReportService } from '@n-database/prisma/prisma-report.service';
import { BaseException } from '@n-exceptions';
import {
  FilterReportFirstOrderCommissionsParams,
} from '@n-modules/report-service/dto/filter-first-order-commissions.dto';
import { FindStaffByIdRequest, FindStaffByIdResponse } from '@n-protos/gen/src/protos/auth-services_pb';
import {
  ExportWarehouseExportTransactionRequest, ExportWarehouseExportTransactionResponse, ExportWarehouseImportTransactionRequest, ExportWarehouseImportTransactionResponse,
} from '@n-protos/gen/src/protos/warehouse-services_pb';
import { getDatesBetween, makePaginationResponse } from '@n-utils';
import { mapKeys } from '@n-utils/map-key.util';
import { Inject, Injectable } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { ClientGrpc } from '@nestjs/microservices';
import {
  AssignedRole,
  AuthServiceUser,
  CategoryType, CateServiceCategory,
  CommissionUnit,
  OptionType,
  OrderStatus,
  OrderType,
  ReportCommissionConsultantType,
} from '@prisma/client';
import moment from 'moment-timezone';
import { firstValueFrom } from 'rxjs';
import { TIMEZONE_VN } from '../../constants/timezone.constant';
import { CategoryRepository } from './categories/category.repository';
import { FilterCustomerLateArrivalParams } from './dto/filter-customer-late-arrival.dto';
import { FilterGeneralPharmacistParams } from './dto/filter-general-pharmacist.dto';
import { FilterReportAppointmentsParams } from './dto/filter-report-appointments.dto';
import { FilterReportArrivalParams } from './dto/filter-report-arrival.dto';
import { FilterReportBranchRevenueSummaryParams } from './dto/filter-report-branch-revenue-summary.dto';
import { FilterCheckupParams } from './dto/filter-report-checkup.dto';
import { FilterClinicParams } from './dto/filter-report-clinic.dto';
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
import { FilterCustomerByStaffAssignmentsDto } from './dto/filter-report-service-customer-staff-assignments';
import { FilterStaffCommissionByOrderDto, FilterStaffCommissionByOrderParams } from './dto/filter-report-staff-commission-by-order.dto';
import { FilterReportSummaryParams } from './dto/filter-report-summary.dto';
import { FilterFindStatsNewReferredCustomersParams } from './dto/filter-stats-new-referred-customers.dto';
import { FilterSummaryWarehouseInventoryDto } from './dto/filter-summary-warehouse-inventory.dto';
import { FilterVipPurchaseGroupParams } from './dto/filter-vip-purchase-group.dto';
import { FilterExportTransactionsParams } from './dto/filter-warehouse-export-transactions.dto';
import { FilterImportTransactionParams } from './dto/filter-warehouse-import-transaction.dto';
import { FilterWarehouseInventoryDto } from './dto/filter-warehouse-inventory.dto';
import { UpdateCustomerAttritionBasisDto } from './dto/update-customer-attrition-basis.dto';
import { UpdateCustomerAttritionReasonDto } from './dto/update-customer-attrition-reason.dto';
import { UpdateServiceUsageDto } from './dto/update-service-usage.dto';
import { ReportJobRepository } from './jobs/report-job.repository';
import { formatTimestampToDate, recipeCommissionReceivedAmount } from './reports.recipe';
import { ReportsRepository } from './reports.repository';
import { VipTypeRepository } from './vip-types/vip-types.repository';
import { FilterOrderBothTypesReportParams } from './dto/filter-report-revenue-order-both-types.dto';
import { ManagementReportRepository } from './report-management/report-management.repository';
import { FilterReportCapacityDto } from './dto/filter-report-capacity.dto';
import { CapacityHistoryOptionsRepository } from './capacity-history-options/capacity-history-options.repository';
import { FilterReportCapacityClinicDto } from './dto/filter-report-capacity-clinic.dto';

const TEST_BRANCH = 'TEST Chi nhánh';
@Injectable()
export class ReportsService {
  private authGrpcClient;

  private warehouseGrpcClient;

  private readonly timezone = 'Asia/Ho_Chi_Minh';

  constructor(
    private readonly reportsRepository: ReportsRepository,
    private readonly vipTypeRepository: VipTypeRepository,
    private readonly prismaService: PrismaReportService,
    private readonly reportJobRepository: ReportJobRepository,
    private readonly categoryRepository: CategoryRepository,
    private readonly managementReportRepository: ManagementReportRepository,
    private readonly capacityHistoryOptionsRepository: CapacityHistoryOptionsRepository,
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
    @Inject('AUTH_GRPC_SERVICE') private readonly authGrpc: ClientGrpc,
    @Inject('WAREHOUSE_GRPC_SERVICE') private readonly warehouseGrpc: ClientGrpc,
  ) {
  }

  onModuleInit() {
    this.authGrpcClient = this.authGrpc.getService('AuthServices');
    this.warehouseGrpcClient = this.warehouseGrpc.getService('WarehouseServices');
  }

  formatDate(date: Date): string {
    return moment(date).tz(this.timezone).format('DD/MM/YYYY');
  }

  async reportRevenueByOrder(platformId: number, filter: FilterOrderReportParams, limit: number, offset: number, mapping: Record<string, string>) {
    const { paymentMethodMapping, ...updatedFilter } = filter;

    const orders = await this.reportsRepository.reportRevenueByOrder(platformId, updatedFilter, limit, offset);

    const data = orders.map((order) => {
      const report = {
        ...order,
        date: moment(order.date).tz(this.timezone).format('DD/MM/YYYY'),
        orderCreatedAt: moment(order.orderCreatedAt).tz(this.timezone).format('DD/MM/YYYY'),
        status: ORDER_STATUSES[order.status],
        quantity: order.quantity.map((one) => Number(one) || 0),
        sellingPrice: order.sellingPrice.map((one) => Number(one) || 0),
        totalDiscount: order.totalDiscount.map((one) => Number(one) || 0),
        totalDiscountVoucher: order.totalDiscountVoucher.map((one) => Number(one) || 0),
        finalSellingPrice: order.finalSellingPrice.map((one) => Number(one) || 0),
        itemTotalPrice: order.itemTotalPrice.map((one) => Number(one) || 0),
        totalAmount: Number(order.totalAmount) || 0,
        actualReceivedAmount: Number(order.actualReceivedAmount) || 0,
        ...(order.payments as Record<any, any>),
      };
      return mapKeys(report, mapping);
    });

    if (orders.length < limit) {
      const allOrders = await this.reportsRepository.reportRevenueByOrderAll(platformId, updatedFilter);

      const totalPaymentAmount = {};
      Object.keys(paymentMethodMapping).forEach((key) => {
        totalPaymentAmount[key] = 0;
      });

      let sumTotalAmount = 0;
      let sumActualReceivedAmount = 0;

      allOrders.forEach((order) => {
        Object.keys(paymentMethodMapping).forEach((key) => {
          totalPaymentAmount[key] += order.payments[key] ?? 0;
        });

        sumTotalAmount += Number(order.totalAmount || 0);
        sumActualReceivedAmount += Number(order.actualReceivedAmount || 0);
      });

      const totalAmount = {
        itemTotalPrice: 'Tổng cộng',
        totalAmount: sumTotalAmount,
        actualReceivedAmount: sumActualReceivedAmount,
        ...totalPaymentAmount,
      };

      return [...data, mapKeys(totalAmount, mapping)];
    }

    return data;
  }

  async reportRevenueByOrderBothTypes(platformId: number, filter: FilterOrderBothTypesReportParams, limit: number, offset: number, mapping: Record<string, string>) {
    const { paymentMethodMapping, ...updatedFilter } = filter;

    const orders = await this.reportsRepository.getRevenueByOrder(platformId, { ...updatedFilter }, limit, offset);

    const listSellingOrderCodes = orders.filter((order) => order.orderType === OrderType.SOR).map((order) => order.referenceCode);

    const listSellingOrders = listSellingOrderCodes.length > 0 ? await this.reportsRepository.getRevenueByOrderByCode(platformId, updatedFilter, listSellingOrderCodes) : [];

    const listOrders = [...orders, ...listSellingOrders];

    const listReturnOrders = await this.reportsRepository.getRevenueByOrderByReferenceCode(platformId, updatedFilter, orders.map((order) => order.code));

    const data = orders.filter((order) => {
      const sellingOrder = order.orderType === OrderType.SO ? order : listOrders.find((one) => one.code === order.referenceCode);
      const returnOrders = listReturnOrders.filter((one) => one.referenceCode === (order.orderType === OrderType.SO ? order.code : order.referenceCode));

      const totalReturnedAmount = returnOrders.reduce((acc, cur) => acc + Number(cur.totalAmount), 0);

      if (Number(sellingOrder?.totalAmount) === totalReturnedAmount) {
        const listLotNumberFromReturnOrders = returnOrders.flatMap((one) => one.lotNumber).filter(Boolean);
        const listLotNumberFromSellingOrder = sellingOrder?.lotNumber?.filter(Boolean) ?? [];

        if (listLotNumberFromReturnOrders.every((lotNumber) => listLotNumberFromSellingOrder.includes(lotNumber))) {
          return false;
        }
      }

      return true;
    }).map((order) => {
      const report = {
        ...order,
        date: moment(order.date).tz(this.timezone).format('DD/MM/YYYY'),
        orderCreatedAt: moment(order.orderCreatedAt).tz(this.timezone).format('DD/MM/YYYY'),
        status: ORDER_STATUSES[order.status],
        quantity: order.quantity.map((one) => Number(one) || 0),
        sellingPrice: order.sellingPrice.map((one) => Number(one) || 0),
        totalDiscount: order.totalDiscount.map((one) => Number(one) || 0),
        totalDiscountVoucher: order.totalDiscountVoucher.map((one) => Number(one) || 0),
        finalSellingPrice: order.finalSellingPrice.map((one) => Number(one) || 0),
        itemTotalPrice: order.itemTotalPrice.map((one) => (order.orderType === OrderType.SO ? Number(one || 0) : (Number(one || 0) * (-1)))),
        totalAmount: order.orderType === OrderType.SO ? Number(order.totalAmount) : (Number(order.totalAmount) * (-1)),
        actualReceivedAmount: order.orderType === OrderType.SO ? Number(order.actualReceivedAmount) : (Number(order.actualReceivedAmount) * (-1)),
        ...(order.orderType === OrderType.SOR ? Object.fromEntries(
          Object.entries(order.payments as Record<any, any>)
            .map(([key, value]) => [key, Number(value) * -1]),
        ) : order.payments as Record<any, any>),
      };
      return mapKeys(report, mapping);
    });

    if (orders.length < limit) {
      const allOrders = await this.reportsRepository.reportRevenueByOrderAllBothTypes(platformId, updatedFilter);

      const totalPaymentAmount = {};
      Object.keys(paymentMethodMapping).forEach((key) => {
        totalPaymentAmount[key] = 0;
      });

      let sumTotalAmount = 0;
      let sumActualReceivedAmount = 0;

      allOrders.forEach((order) => {
        Object.keys(paymentMethodMapping).forEach((key) => {
          totalPaymentAmount[key] += order.orderType === OrderType.SO ? (order.payments[key] ?? 0) : (order.payments[key] ?? 0 * (-1));
        });

        sumTotalAmount += Number(order.orderType === OrderType.SO ? order.totalAmount : (Number(order.totalAmount) * (-1)));
        sumActualReceivedAmount += Number(order.orderType === OrderType.SO ? order.actualReceivedAmount : (Number(order.actualReceivedAmount) * (-1)));
      });

      const totalAmount = {
        itemTotalPrice: 'Tổng cộng',
        totalAmount: sumTotalAmount,
        actualReceivedAmount: sumActualReceivedAmount,
        ...totalPaymentAmount,
      };

      return { data: [...data, mapKeys(totalAmount, mapping)], fullLength: orders.length };
    }

    return { data, fullLength: orders.length };
  }

  async reportRevenueByPayment(platformId: number, limit: number, offset: number, filter: FilterReportRevenueByPaymentParams, mapping: Record<string, string>) {
    const from = filter.from ? new Date(moment(filter.from).tz(this.timezone).format('YYYY-MM-DD')) : null; // Default to current date
    const to = filter.to ? new Date(moment(filter.to).tz(this.timezone).format('YYYY-MM-DD')) : null; // Default to current date

    const reports = await this.reportsRepository.reportRevenueByPayment(platformId, limit, offset, { ...filter, from, to });

    const formattedReport = reports.reduce((acc, report) => {
      const paymentDate = moment(report.date).format('DD/MM/YYYY');

      // Check if acc[paymentDate] exists; if not, initialize it
      if (!acc[paymentDate]) {
        acc[paymentDate] = mapKeys({ paymentDate, totalAmount: 0 }, mapping);
      }

      // Now you can safely access acc[paymentDate]['paymentDate']
      acc[paymentDate][report.name] = Number(report.amount);
      acc[paymentDate][REVENUE_BY_PAYMENT_MAPPING.totalAmount] =
        Number(acc[paymentDate][REVENUE_BY_PAYMENT_MAPPING.totalAmount]) + Number(report.amount);

      return acc;
    }, {});

    const dateRange = await this.getPaymentRange(platformId, filter.from, filter.to);
    const result = [];
    dateRange.slice(offset, limit).forEach((date) => {
      if (formattedReport[date]) {
        result.push(formattedReport[date]);
      } else {
        result.push(mapKeys({ paymentDate: date, totalAmount: 0 }, mapping));
      }
    });

    if (dateRange.length < offset + limit && offset + limit < dateRange.length + limit) {
      const methodTotals = await this.reportsRepository.reportRevenueByPaymentWithTotal(platformId, { ...filter, from, to });

      const methodTotalRevenues: { [key: string]: number | string } = {};
      methodTotalRevenues.paymentDate = REVENUE_BY_PAYMENT_MAPPING.totalAmount;

      methodTotals.forEach((method) => {
        methodTotalRevenues[`P${method.id}`] = Number(method.total) || 0;
        methodTotalRevenues.totalAmount =
          Number(methodTotalRevenues.totalAmount || 0) + Number(method.total);
      });

      return [...result, mapKeys(methodTotalRevenues, mapping)];
    }
    return result;
  }

  async reportRevenueByProduct(platformId: number, limit: number, offset: number, filter: FilterReportRevenueByProductParams) {
    const from = filter.from ? new Date(moment(filter.from).tz(this.timezone).format('YYYY-MM-DD')) : null; // Default to current date
    const to = filter.to ? new Date(moment(filter.to).tz(this.timezone).format('YYYY-MM-DD')) : null; // Default to current date

    // Execute the reportRevenueByProduct method with the updated filter
    const result = await this.reportsRepository.reportRevenueByProduct(platformId, limit, offset, { ...filter, from, to });

    const formattedResult = result.map((item) => {
      const preTaxPrice = Math.round(Number(item.sellingPrice) / (1 + item.vatRate));
      const vatAmount = Math.round(preTaxPrice * item.vatRate);
      const formatted = {
        productId: item.productId,
        productName: item.productName,
        sku: item.sku,
        uomName: item.uomName,
        branchName: item.branchName,
        totalQuantity: item._sum.totalQuantity,
        returnedQuantity: item._sum.returnedQuantity,
        sellingPrice: item.sellingPrice,
        vatRate: item.vatRate,
        vatAmount,
        preTaxPrice,
        totalAmount: item._sum.totalAmount,
        finalAmount: item._sum.finalAmount,
        totalDiscount: item._sum.totalDiscount,
      };
      return mapKeys(formatted, PRODUCT_MAPPING);
    });

    if (result.length < limit) {
      const sumResult = await this.reportsRepository.reportRevenueByProductAll(platformId, { ...filter, from, to });
      const sumData = {
        productId: '',
        productName: 'Tổng cộng',
        sku: '',
        uomName: '',
        branchName: '',
        totalQuantity: sumResult._sum.totalQuantity,
        returnedQuantity: sumResult._sum.returnedQuantity,
        sellingPrice: '',
        vatRate: '',
        vatAmount: '',
        preTaxPrice: '',
        totalAmount: sumResult._sum.totalAmount,
        finalAmount: sumResult._sum.finalAmount,
        totalDiscount: sumResult._sum.totalDiscount,
      };

      return [...formattedResult, mapKeys(sumData, PRODUCT_MAPPING)];
    }

    return formattedResult;
  }
  async reportAppointments(
    platformId: number,
    branch: CateServiceCategory,
    filter: FilterReportAppointmentsParams
  ) {
    const report =
      (await this.reportsRepository.countAppointmentByBranchIdGroupByStatus(
        platformId,
        branch.id,
        filter
      )) ?? [];

    // Default data: gán tất cả statusName trong APPOINTMENT_MAPPING = 9
    let data = Object.keys(APPOINTMENT_MAPPING).reduce(
      (acc, key) => ({ ...acc, [key]: 0 }),
      {}
    );

    // Nếu có report thì override giá trị mặc định
    for (const curr of report) {
      data[curr.statusName] = Number(curr.appointmentCount ?? 9);
    }

    const totalCount = report.length
      ? report.reduce(
        (acc, curr) => acc + Number(curr.appointmentCount ?? 0),
        0
      )
      : 0; // nếu không có report thì totalCount cũng = 9

    data = {
      ...data,
      branchName: branch.name,
      totalCount,
    };

    return mapKeys(data, APPOINTMENT_MAPPING);
  }

  async reportArrivalTime(platformId: number, filter: FilterReportArrivalParams, date: string, fromDate: Date, toDate: Date) {
    const branches = await this.getCategories(platformId, { type: CategoryType.branch, ...(filter.branchIds?.length && { ids: filter.branchIds }) });

    const queryResult = date !== 'total' ? await this.reportsRepository.reportArrivalTime(platformId, filter, { date })
      : await this.reportsRepository.reportArrivalTime(platformId, filter, {
        fromDate: new Date(moment(fromDate).tz(TIMEZONE_VN).format('YYYY-MM-DD')),
        toDate: new Date(moment(toDate).tz(TIMEZONE_VN).format('YYYY-MM-DD')),
      });

    const arrivalCount = branches.map((branch) => ({
      branchName: branch.name,
      ...(
        ARRIVAL_TIME_LIST.reduce((acc, cur) => ({
          ...acc,
          [cur]: queryResult.find((one) => one.branchId === branch.id && one.time === cur)?._sum?.count ?? 0,
        }), {})
      ),

    }));

    const data = {
      date: date !== 'total' ? moment(date).format('DD-MM-YYYY') : 'Tổng cộng',
      branchName: arrivalCount.map((one) => one.branchName),
      ...(
        ARRIVAL_TIME_LIST.reduce((acc, cur) => ({
          ...acc,
          [cur]: arrivalCount.map((one) => one[cur]),
        }), {})
      ),
    };

    return mapKeys(data, REPORT_ARRIVAL_TIME_MAPPING);
  }

  async reportCustomerCountPerStaff(platformId: number, staff: AuthServiceUser, mapping: Record<string, string>, filter: FilterReportCustomerPerStaffParams) {
    const report = await this.reportsRepository.reportCustomerCountPerStaff(platformId, staff.id, filter);
    const formattedReport = report.reduce((acc, curr) => ({
      ...acc, [curr.branchName]: curr.servedCount,
    }), {});

    const data = {

      ...formattedReport,
      servedStaffCode: staff.code,
      servedStaffName: staff.name,
      totalCount: report.reduce((acc, curr) => acc + Number(curr.servedCount), 0),
    };

    return mapKeys(data, mapping);
  }

  async reportCustomersByContactChannel(platformId: number, isToday: boolean, filter: FilterReportCustomerByChannelParams) {
    let report = [];

    if (isToday) {
      report = await this.managementReportRepository.reportContactChannelV2(
        platformId,
        filter,
      );
    } else {
      report = await this.managementReportRepository.findContactChannel(platformId, {
        from: filter.createdDateFrom,
        to: filter.createdDateTo,
      });
    }

    // Tối ưu: format data và tính tổng trong cùng một loop
    let totals = {
      leadsCount: 0,
      invoiceCount: 0,
      firstOrderRevenue: 0,
      noInvoiceCount: 0,
      goWithNewCount: 0,
      goWithOldCount: 0,
      referredCustomerCount: 0,
      visitCount: 0,
    };

    const formatData = report.map((one) => {
      const leadsCount = one.leadsCount ? Number(one.leadsCount) : 0;
      const invoiceCount = one.invoiceCount ? Number(one.invoiceCount) : 0;
      const firstOrderRevenue = one.firstOrderRevenue ? Number(one.firstOrderRevenue) : 0;
      const visitCount = Number(one.visitCount || 0);
      const noInvoiceCount = visitCount - invoiceCount;
      const goWithNewCount = Number(one.goWithNewCount || 0);
      const goWithOldCount = Number(one.goWithOldCount || 0);
      const referredCustomerCount = Number(one.referredCustomerCount || 0);

      // Cộng dồn totals
      totals.leadsCount += leadsCount;
      totals.invoiceCount += invoiceCount;
      totals.firstOrderRevenue += firstOrderRevenue;
      totals.noInvoiceCount += noInvoiceCount;
      totals.goWithNewCount += goWithNewCount;
      totals.goWithOldCount += goWithOldCount;
      totals.referredCustomerCount += referredCustomerCount;
      totals.visitCount += visitCount;

      return {
        contactChannelId: one.contactChannelId,
        contactChannelName: one.contactChannelName,
        leadsCount,
        invoiceCount,
        firstOrderRevenue,
        noInvoiceCount,
        goWithNewCount,
        goWithOldCount,
        referredCustomerCount,
        conversionRate: visitCount ? ((invoiceCount * 100) / visitCount).toFixed(2) : 0,
        visitCount,
      };
    });

    // Tạo dòng tổng
    const totalRow = {
      contactChannelId: null,
      contactChannelName: 'Tổng',
      ...totals,
      conversionRate: totals.visitCount ? ((totals.invoiceCount * 100) / totals.visitCount).toFixed(2) : 0,
    };

    const dataWithTotal = [...formatData, totalRow];

    return dataWithTotal.map((one) => mapKeys(one, CUSTOMER_BY_CHANNEL_MAPPING));
  }

  async findStatsNewReferredCustomers(platformId: number, branch: CateServiceCategory, filter: FilterFindStatsNewReferredCustomersParams) {
    const report = await this.reportsRepository.findStatsNewReferredCustomers(platformId, branch.id, filter);

    const data = {
      firstBranchName: branch.name,
      countOldCustomers: report?.countOldCustomers ?? 0,
      countNewCustomers: report?.countNewCustomers ?? 0,
      countNewCustomersVisits: report?.countNewCustomersVisits ?? 0,
      totalAmount: report?.totalAmount ?? 0,
      avgAmount: Math.round((report?.totalAmount ? Number(report?.totalAmount) : 0) / (report?.countNewCustomersVisits ? Number(report?.countNewCustomersVisits) : 1)),
    };
    return mapKeys(data, NEWLY_REFERRED_CUSTOMERS_MAPPING);
  }

  async reportServedStaff(platformId: number, staff: AuthServiceUser, filter: FilterReportServedStaffParams) {
    const report = await this.reportsRepository.reportServedStaff(platformId, staff.id, filter);

    return report.map((one) => mapKeys({
      ...one,
      servedStaffName: staff.name,
      servedStaffCode: staff.code,
    }, SERVED_STAFF_MAPPING));
  }

  async reportServedStaffV2({
    platformId, start, end, titleIds, branchId,
  }: { platformId: number, start: Date, end: Date, titleIds?: number[], branchId?: number }) {
    const result = await this.prismaService.reportServiceServedStaff.findMany({
      where: {
        platformId,
        createdAt: {
          gte: start,
          lt: end,
        },
        titleId: {
          in: titleIds,
        },
        branchId,
      },
    });

    const data = result.reduce((acc, cur) => {
      const found = acc.find((one) => one.servedStaffId === cur.servedStaffId);

      if (!found) {
        acc.push(cur);
      } else {
        if (cur.title) found.title = cur.title;
        found.countNewCustomer += cur.countNewCustomer;
        found.countOldCustomer += cur.countOldCustomer;
        found.newCustomerAverageTime =
          (found.newCustomerAverageTime * found.countNewCustomer + Number(cur.newCustomerAverageTime) * cur.countNewCustomer) /
          (found.countNewCustomer + cur.countNewCustomer);
        found.oldCustomerAverageTime =
          (found.oldCustomerAverageTime * found.countOldCustomer + Number(cur.oldCustomerAverageTime) * cur.countOldCustomer) /
          (found.countOldCustomer + cur.countOldCustomer);
        found.countCustomer += cur.countCustomer;
        found.countCustomerSuccess += cur.countCustomerSuccess;
      }
      return acc;
    }, []);

    return data.map((one) => {
      const newDuration = moment.duration(one.newCustomerAverageTime, 'milliseconds');
      const oldDuration = moment.duration(one.oldCustomerAverageTime, 'milliseconds');

      return mapKeys({
        ...one,
        newCustomerAverageTime: `${newDuration.minutes()}m${newDuration.seconds()}s`,
        oldCustomerAverageTime: `${oldDuration.minutes()}m${oldDuration.seconds()}s`,
        countSuccess: one.countCustomerSuccess,
      }, SERVED_STAFF_MAPPING);
    });
  }

  async reportCustomerByStaffAssignments(platformId: number, filter: FilterCustomerByStaffAssignmentsDto, staffId: number, mapping: any) {
    const { from, to } = filter;

    const result = await this.prismaService.reportServiceCustomerByStaffAssignments.groupBy({
      where: {
        platformId,
        staffId,
        ...((!!from || !!to) && {
          createdAt: {
            ...(!!from && { gte: from }),
            ...(!!to && { lte: to }),
          },
        }),
      },
      _sum: {
        countOrder: true,
      },
      by: ['staffId', 'staffName', 'branchName', 'branchId'],
    });

    const cleanedResult = [];

    // eslint-disable-next-line no-restricted-syntax
    for (const one of result) {
      const staff = cleanedResult.find((item) => item.staffId === one.staffId);

      if (staff) {
        staff[`B${one.branchId}`] = one._sum.countOrder;
        staff.totalCount += one._sum.countOrder;
      } else {
        cleanedResult.push({
          staffId: one.staffId,
          staffName: one.staffName,
          [`B${one.branchId}`]: one._sum.countOrder,
          totalCount: one._sum.countOrder,
        });
      }
    }

    return cleanedResult.map((one) => mapKeys(one, mapping));
  }

  async reportPrescriptionItems(platformId: number, offset: number, limit: number, filter: FilterReportPrescriptionParams, branchMapping: Record<string, string>) {
    const report = await this.reportsRepository.findPrescriptionItems(platformId, offset, limit, filter);

    const mappedData = report.map((one, index) => {
      const data = {
        ...one, createdAt: this.formatDate(one.date), number: offset + index + 1, note: '', branchName: branchMapping[one.branchId],
      };
      return mapKeys(data, PRESCRIPTION_MAPPING);
    });

    if (mappedData.length < limit) {
      const countTotal = await this.reportsRepository.countQuantityOfPrescriptionItems(platformId, filter);

      const countData = {
        createdAt: '',
        number: '',
        branchName: '',
        productName: 'Tổng cộng',
        description: '',
        uomName: '',
        quantity: countTotal._sum.quantity,
        customerName: '',
        customerAddress: '',
        note: '',
      };

      return [...mappedData, mapKeys(countData, PRESCRIPTION_MAPPING)];
    }

    return mappedData;
  }

  async reportOutpatient(platformId: number, offset: number, limit: number, filter: FilterReportOutpatientParams) {
    const data = await this.reportsRepository.reportOutpatient(platformId, offset, limit, filter);
    return data.map((one) => mapKeys({ ...one, date: moment(one.date).tz(this.timezone).format('DD/MM/YYYY') }, OUTPATIENT_MAPPING));
  }

  async getPaymentRange(platformId: number, from: Date, to: Date) {
    const start = from ? new Date(from) : (await this.reportsRepository.getOldestPayment(platformId)).createdAt;
    const end = to ? new Date(to) : (await this.reportsRepository.getLatestPayment(platformId)).createdAt;
    return getDatesBetween(start, end);
  }

  async getMovementRange(platformId: number, from: Date, to: Date) {
    const start = from ? new Date(from) : (await this.reportsRepository.getOldestMovement(platformId)).createdAt;
    const end = to ? new Date(to) : (await this.reportsRepository.getLatestMovement(platformId)).createdAt;
    return getDatesBetween(start, end);
  }

  async getFormRange(platformId: number) {
    const start = (await this.reportsRepository.getOldestFormResponse(platformId)).createdAt;
    const end = await this.reportsRepository.getLatestFormResponse(platformId);
    return getDatesBetween(start, end.createdAt);
  }

  async getAutoCompleteOptions(platformId: number, type: OptionType) {
    return this.reportsRepository.getAutoCompleteOptions(platformId, type);
  }

  async getStaffs(platformId: number, titleIds?: number[]) {
    return this.reportsRepository.getStaffs(platformId, titleIds);
  }

  async getAssisgnedStaffs(platformId: number, titleIds?: number[]) {
    return this.reportsRepository.getAssignedStaffs(platformId, titleIds);
  }

  async getCategories(platformId: number, { type, ids }: { type?: CategoryType, ids?: number[] }) {
    return this.reportsRepository.getCategories(platformId, { type, ids });
  }

  async reportCheckup(platformId: number, filter: FilterCheckupParams, limit: number, offset: number) {
    const LOGIC_SWITCH_DATE = moment.tz(NEW_MEDICAL_EXAMINATION_BOOK_LOGIC_EFFECTIVE_DATE, TIMEZONE_VN).toDate();

    const result = await this.reportsRepository.findMedicalExaminationBook(platformId, filter, limit, offset);

    let CHECKUP_MAPPING;
    if (moment(filter.from).isSameOrAfter(LOGIC_SWITCH_DATE)) {
      CHECKUP_MAPPING = CHECKUP_MAPPING_V2;
    } else if (moment(filter.to).isBefore(LOGIC_SWITCH_DATE)) {
      CHECKUP_MAPPING = CHECKUP_MAPPING_V1;
    } else {
      CHECKUP_MAPPING = CHECKUP_MAPPING_V2;
    }

    return result.map((one, index) => {
      const isNewVersion = moment(one.date).isSameOrAfter(LOGIC_SWITCH_DATE);

      const formatted = {
        ...one,
        index: offset + index + 1,
        date: moment(one.date).tz(this.timezone).format('DD/MM/YYYY'),
        time: moment(one.date).tz(this.timezone).format('hh:mm'),
        notes: null,
        ethnicity: 'Kinh',
        ...(isNewVersion ? {
          birth: one.birth ? moment(one.birth).tz(this.timezone).format('DD/MM/YYYY') : '',
          // eslint-disable-next-line no-nested-ternary
          sex: one.male ? 'Nam' : one.female ? 'Nữ' : '',
        } : {}),
        prescriptionItems: one.prescriptionItems ? (one.prescriptionItems as string[][]).map((item) => `- ${item[0]}: ${item[1]} ${item[2]}`).join('\n') : '',
      };

      return mapKeys(formatted, CHECKUP_MAPPING);
    });
  }

  async reportClinic(platformId: number, filter: FilterClinicParams, limit: number, offset: number) {
    const from = filter.from ? filter.from : moment.tz(this.timezone).startOf('day').toDate();
    const to = filter.to ? filter.to : moment.tz(this.timezone).endOf('day').toDate();

    const result = await this.reportsRepository.reportClinicUsage(platformId, { ...filter, from, to }, limit, offset);
    return result.map((one) => mapKeys({
      ...one,
      dateCreated: formatTimestampToDate(one.dateCreated),
      startTime: formatTimestampToDate(one.startTime, 'time'),
      endTime: formatTimestampToDate(one.endTime, 'time'),
    }, CLINIC_MAPPING));
  }

  async reportStaffClinic(platformId: number, filter: FilterClinicParams, limit: number, offset: number) {
    const {
      reportClinicUsage,
      shifts,
    } = await this.reportsRepository.reportStaffClinicUsage(platformId, filter, limit, offset);

    const result = reportClinicUsage.map((item) => {
      const { createdById } = item;
      const userShifts = shifts.filter((shift) => shift.staffId === createdById && item.branchId === shift.branchId);

      let totalShiftHours = 0;
      userShifts.forEach(({ shift }) => {
        const start = moment(shift.start);
        const end = moment(shift.end);
        const diffHours = end.diff(start, 'hours', true);
        totalShiftHours += diffHours;
      });

      totalShiftHours = Math.abs(totalShiftHours);

      return {
        createdById: item.createdById,
        createdByName: item.createdByName,
        createdByTitleName: item.createdByTitleName,
        branchName: item.branchName,
        totalTimeHours: item?.totalTimeHours,
        totalAverageCompletionTime: item?.totalCompletionTime,
        totalShiftHours,
        totalPerformance: item?.totalTimeHours != null ? Math.round((item.totalTimeHours / totalShiftHours) * 100) : null,
        totalCustomer: item.totalCustomer,
        totalQuantity: item.totalQuantity,
        totalCommission: item.totalCommission,
        totalCommissionByCustomer: item.totalCommissionReceived - item.totalCommission,
        totalCommissionReceived: item.totalCommissionReceived,
      };
    });

    return result.map((one) => mapKeys(one, CLINIC_STAFF_REPORT_MAPPING));
  }

  async reportCommissionOrderSellingConsultant(
    platformId: number,
    filter: FilterReportServiceCommissionRevenueConsultantParams,
    limit: number,
    offset: number,
  ) {
    const orderPayments = await this.prismaService.orderServicePayment.findMany({
      where: {
        platformId,
        createdAt: {
          gte: filter.from,
          lt: filter.to,
        },
        order: {
          orderType: OrderType.SO,
          status: { in: [OrderStatus.EXPORTED, OrderStatus.PAID] },
          referenceCode: { not: '' },
        },
      },
      select: {
        createdAt: true,
        order: {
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
                priceAfterDiscount: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      distinct: ['orderId'],
      skip: offset,
      take: limit,
    });

    // get only productId from order
    const productIds = orderPayments
      .flatMap((payment) => payment.order.orderServiceItems.map((item) => item.productId))
      .reduce((uniqueIds, productId) => {
        if (!uniqueIds.includes(productId)) {
          uniqueIds.push(productId);
        }
        return uniqueIds;
      }, []);
    // get all products
    const products = await this.reportJobRepository.getProducts(platformId, productIds);
    // get all unit
    const units = await this.prismaService.reportServiceVipServiceUnit.findMany({});
    // get user relation
    const staffIds: number[] = Array.from(new Set(
      orderPayments.reduce((ids, { order }) => {
        if (order.cashierId && !ids.includes(order.cashierId)) ids.push(order.cashierId);
        if (order.creatorId && !ids.includes(order.creatorId)) ids.push(order.creatorId);
        order.orderServiceItems.forEach((item) => {
          if (item.consultorId && !ids.includes(item.consultorId)) ids.push(item.consultorId);
        });
        return ids;
      }, [] as number[]),
    ));
    const staffs = await this.reportJobRepository.getStaffByIds(platformId, staffIds, ['title']);
    // get all product prescription
    const prescriptionCodes = orderPayments.map((payment) => payment.order.referenceCode);
    const prescriptions = await this.prismaService.clinicServicePrescription.findMany({
      where: {
        code: { in: prescriptionCodes },
      },
      select: {
        code: true,
        items: {
          where: {
            isActive: true,
          },
        },
      },
    });

    return orderPayments
      .flatMap((orderPayment) => {
        const { order } = orderPayment;
        // get latest order payment
        return order.orderServiceItems.map((orderItem) => {
          const product = products.find((item) => item.id === orderItem.productId);
          const typeReport = orderItem.consultorId ? ReportCommissionConsultantType.SALE : ReportCommissionConsultantType.NURSE;
          const prescription = prescriptions.find((item) => item.code === order.referenceCode);
          if (prescription && typeReport === 'SALE') {
            const productPrescription = prescription.items.find((item) => item.productId === orderItem.productId);
            if (productPrescription) return null;
          }
          const consultorId = orderItem.consultorId || order.cashierId || order.creatorId;
          const consultorName = orderItem.consultorName || order.cashierName || order.creatorName;
          // get product commission by productId and titleId consultant
          const consultor = staffs.find((staff) => staff.id === consultorId);
          const consultorCategory = consultor?.userCategories?.find((category) => category.category.categoryType === 'title');
          const consultorTitleId = consultorCategory?.category?.id;
          const productCommission = product.commissions?.find((item) => {
            if (!consultorTitleId) return null;
            return item.titleId === consultorTitleId
              && item.start <= orderPayment.createdAt
              && (!item.end || item.end > orderPayment.createdAt);
          });
          const isCommission = product.commissionUnit === CommissionUnit.CONVERSION_BY_DISCOUNTED_PRICE;
          const { priceAfterDiscount } = orderItem;

          const unitCommission = units.find((record) => {
            const minPriceValid = record.minPriceAfterDiscount === null || priceAfterDiscount >= record.minPriceAfterDiscount;
            const maxPriceValid = record.maxPriceAfterDiscount === null || priceAfterDiscount < record.maxPriceAfterDiscount;
            return minPriceValid && maxPriceValid;
          });
          const unitCommissionValue = isCommission ? unitCommission?.unit : 0;
          const commissionRate = productCommission?.commissionRate || 0;
          const commissionCash = productCommission?.commissionCash || 0;
          const commissionAmount = recipeCommissionReceivedAmount(
            priceAfterDiscount,
            { commissionRate, commissionCash },
            orderItem.quantity,
          );

          return {
            platformId,
            type: typeReport,
            customerId: order.customerId,
            customerName: order.customerName,
            orderCode: order.code,
            paymentDate: orderPayment.createdAt,
            consultorId,
            consultorName,
            consultorTitleId: consultorTitleId || 20,
            productId: orderItem.productId,
            productName: orderItem.productName,
            priceAfterDiscount,
            productQuantity: orderItem.quantity,
            isCommission,
            unitCommission: unitCommissionValue || 0,
            commissionRate,
            totalUnitCommission: (unitCommissionValue || 0) * orderItem.quantity,
            commissionCash,
            commissionAmount,
          };
        });
      })
      .filter((result) => result !== null);
  }

  async reportCommissionOrderReturnConsultant(
    platformId: number,
    filter: FilterReportServiceCommissionRevenueConsultantParams,
    limit: number,
    offset: number,
  ) {
    const orderPayments = await this.prismaService.orderServicePayment.findMany({
      where: {
        platformId,
        createdAt: {
          gte: filter.from,
          lt: filter.to,
        },
        order: {
          orderType: OrderType.SOR,
          status: { in: [OrderStatus.IMPORTED, OrderStatus.PAID] },
          referenceCode: { not: '' },
        },
      },
      select: {
        createdAt: true,
        order: {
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
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      distinct: ['orderId'],
      skip: offset,
      take: limit,
    });

    const orderProductPairs = orderPayments.flatMap(({ order }) => order.orderServiceItems.map((item) => ({
      orderCode: order.referenceCode,
      productId: item.productId,
    })));

    const reportOrderSellings = await this.prismaService.reportServiceCommissionRevenueConsultant.findMany({
      where: {
        platformId,
        OR: orderProductPairs.map(({ orderCode, productId }) => ({
          AND: [
            { orderCode },
            { productId },
          ],
        })),
      },
    });

    return orderPayments.flatMap((orderPayment) => {
      const { order } = orderPayment;

      return order.orderServiceItems.map((orderItem) => {
        const reportOrderSelling = reportOrderSellings.find(
          (report) => report.orderCode === order.referenceCode && report.productId === orderItem.productId,
        );

        delete reportOrderSelling.id;
        delete reportOrderSelling.createdAt;
        delete reportOrderSelling.updatedAt;

        return {
          ...reportOrderSelling,
          paymentDate: orderPayment.createdAt,
          orderCode: order.code,
          productQuantity: -orderItem.quantity,
          totalUnitCommission: -reportOrderSelling.unitCommission * orderItem.quantity,
          commissionAmount: recipeCommissionReceivedAmount(
            reportOrderSelling.priceAfterDiscount,
            {
              commissionRate: reportOrderSelling.commissionRate,
              commissionCash: reportOrderSelling.commissionCash,
            },
            -orderItem.quantity,
          ),
        };
      });
    });
  }

  async reportCommissionRevenueConsultant(
    platformId: number,
    codeReport: string,
    filter: FilterReportServiceCommissionRevenueConsultantParams,
    limit: number,
    offset: number,
  ) {
    const reportType = await this.reportsRepository.getReportType(platformId, codeReport);

    const consultorTitleIds = reportType?.reportServiceCommissionTitle?.map(({ titleId }) => titleId);

    const result = await this.reportsRepository.reportCommissionRevenueConsultant(
      platformId,
      { ...filter, consultorTitleIds },
      limit,
      offset,
    );

    return result.map((one) => mapKeys(one, COMMISSION_REVENUE_CONSULTANT_MAPPING));
  }

  async reportKioskVietNewCustomers(platformId: number, limit: number, offset: number, filter: FilterReportKioskParams) {
    const result = await this.reportsRepository.reportKioskVietNewCustomers(platformId, limit, offset, filter);
    return result.map((one) => mapKeys({
      ...one,
      customerType: 'Cá nhân',
      customerBirth: one.customerBirth ? moment(one.customerBirth).tz(this.timezone).format('YYYY-MM-DD') : '',
    }, KIOSK_VIET_NEW_CUSTOMERS));
  }

  async reportKioskVietExport(platformId: number, limit: number, offset: number, filter: FilterReportKioskParams) {
    const result = await this.reportsRepository.reportKioskVietExport(platformId, limit, offset, filter);
    return result.map((one) => {
      const data = {
        ...one,
        date: one.orderPaidAt ? `${moment(one.orderPaidAt).tz(this.timezone).format('DD-MM-YYYY')} ${moment().tz(this.timezone).format('HH:mm:ss')}` : '',
        channel: 'Bán trực tiếp',
        priceList: 'Bảng giá chung',
        expDate: one.expDate ? moment(one.expDate).tz(this.timezone).format('DD-MM-YYYY') : '',
      };

      return mapKeys(data, KIOSK_VIET_EXPORT);
    });
  }

  async reportKioskVietStocks(platformId: number, limit: number, offset: number, filter: FilterReportKioskStocksParams) {
    const { warehouseId } = filter;
    const result = await this.reportsRepository.reportKioskVietStocks(platformId, limit, offset, filter);

    const filteredResult = result.map((one) => {
      const stocks = (one.stocks as any[]).filter((stock) => stock[warehouseId.toString()]);
      return { ...one, stocks };
    });

    const transformData = filteredResult.map((one, index) => {
      const transformed = {
        STT: offset + index + 1,
        'Tên sản phẩm': one.name,
        'Mã hàng': one.code,
        'Tổng tồn kho': one.totalAmount[warehouseId.toString()],
      };

      one.stocks
        .forEach((stock, stockIndex) => {
          transformed[`Lô ${stockIndex + 1}`] = stock.lotNumber;
          transformed[`Tồn ${stockIndex + 1}`] = stock[warehouseId.toString()];
        });

      return transformed;
    });

    return transformData;
  }

  async reportMisa(platformId: number, limit: number, offset: number, filter: FilterReportKioskParams, mapping: Record<string, string>) {
    const result = await this.reportsRepository.reportMisa(platformId, limit, offset, filter);

    return result.map((one) => {
      const makeArray = (data: any) => Array.from({ length: one.productCodes.length }).map(() => data);

      const numericPayments: Record<string, number> = Object.entries(one.payments).reduce(
        (acc, [key, value]) => {
          const numberValue = Number(value);
          acc[key] = Number.isNaN(numberValue) ? 0 : numberValue; // Kiểm tra NaN
          return acc;
        },
        {} as Record<string, number>,
      );

      // Kiểm tra nếu orderCode chứa "SOR" và chuyển tất cả numericPayments thành số âm
      if (one.orderCode.includes('SOR')) {
        Object.keys(numericPayments).forEach((key) => {
          numericPayments[key] *= -1;
        });
      }

      const data = {
        ...one,
        salesMethod: makeArray('Bán hàng hóa trong nước'),
        paymentMethod: makeArray('Chưa thu tiền'),
        attachedWarehouseExport: makeArray('Có'),
        attachedInvoice: makeArray('Có'),
        issuedInvoice: makeArray('Đã lập'),
        // eslint-disable-next-line no-nested-ternary
        productCodes: one.productCodes.map((productCode) => (productCode ? Number.isNaN(Number(productCode)) ? productCode : Number(productCode) : '')),
        vatAmounts: one.vatAmounts.map((vatAmount) => (vatAmount ? Number(vatAmount) : '')),
        accountingDate: makeArray(one.orderPaidAt ? moment(one.orderPaidAt).tz(this.timezone).format('DD-MM-YYYY') : ''),
        documentDate: makeArray(one.orderPaidAt ? moment(one.orderPaidAt).tz(this.timezone).format('DD-MM-YYYY') : ''),
        documentCode: makeArray(one.orderCode),
        exportCode: makeArray(''),
        contractCode: makeArray(''),
        contractSymbol: makeArray(''),
        invoiceCode: makeArray(''),
        invoiceDate: makeArray(''),
        customerId: makeArray(one.customerId),
        customerName: makeArray(one.customerName),
        customerAddress: makeArray(one.customerAddress),
        taxCode: makeArray(''),
        deliveryUnit: makeArray(''),
        submitter: makeArray(''),
        submitAccount: makeArray(''),
        submitReason: makeArray(''),
        reason: makeArray(one.orderCode),
        expDates: one.expDates.map((expDate) => (expDate ? moment(expDate).tz(this.timezone).format('DD-MM-YYYY') : '')),
        isNote: makeArray('Không'),
        sale: one.prices.map((price) => (Number(price) > 0 ? 'Không' : 'Có')),
        discountRates: makeArray(''),
        discountAmounts: makeArray(''),
        discountAccount: makeArray(''),
        exportTaxPrice: makeArray(''),
        exportTaxRate: makeArray(''),
        exportTaxAmount: makeArray(''),
        exportTaxAccount: makeArray(''),
        otherTaxRate: makeArray(''),
        vatDeclaration: makeArray(''),
        costAccount: makeArray('131'),
        revenueAccount: makeArray('5111'),
        vatAccount: makeArray('33311'),
        capitalAccount: makeArray('632'),
        capitalPrice: makeArray(''),
        capitalAmount: makeArray(''),
        warehouseAccount: makeArray('15611'),
        warehouseCode: makeArray(one.warehouseCode),
        consignedGoods: makeArray(''),
        notUpdatedExportPrice: makeArray('Không chọn'),
        quantities: one.quantities.map((quantity) => (quantity ? Number(quantity) : '')),
        vatRate: one.vatRates.map((vatRate) => `${Number(vatRate) * 100} %`),
        prices: one.prices.map((p) => Number(p)),
        amounts: one.amounts.map((a) => Number(a)),
        paidByCashOrLoyalty: makeArray(one.paidByCashOrLoyalty ? 'Y' : 'N'),
        ...numericPayments,
      };

      return mapKeys(data, mapping);
    });
  }

  async reportMisaType1(platformId: number, limit: number, offset: number, filter: FilterReportKioskParams, mapping: Record<string, string>) {
    const result = await this.reportsRepository.reportMisa(platformId, limit, offset, filter, {
      mode: 'insensitive',
      not: {
        startsWith: 'SOR',
      },
    });

    const mappedResult = result.filter((one) => one.paidByCashOrLoyalty).map((one) => {
      const doesContainService = one.productGroups.some((productGroup) => productGroup === PRODUCT_GROUPS.SERVICE);

      if (!doesContainService) return null;

      const filteredIndexes = one.productNames.map((productName, index) => (productName === 'KM' || productName === 'KM0'
        || one.productGroups[index] === PRODUCT_GROUPS.SERVICE ? index : -1)).filter((index) => index !== -1);

      const makeArray = (data: any) => Array.from({ length: filteredIndexes.length }).map(() => data);

      const data = {
        ...one,
        salesMethod: makeArray('Bán hàng hóa trong nước'),
        paymentMethod: makeArray('Chưa thu tiền'),
        attachedWarehouseExport: makeArray('Có'),
        attachedInvoice: makeArray('Có'),
        issuedInvoice: makeArray('Đã lập'),
        accountingDate: makeArray(one.orderPaidAt ? moment(one.orderPaidAt).tz(this.timezone).format('DD-MM-YYYY') : ''),
        documentDate: makeArray(one.orderPaidAt ? moment(one.orderPaidAt).tz(this.timezone).format('DD-MM-YYYY') : ''),
        documentCode: makeArray(one.orderCode),
        exportCode: makeArray(''),
        contractCode: makeArray(''),
        contractSymbol: makeArray(''),
        invoiceCode: makeArray(''),
        invoiceDate: makeArray(''),
        customerId: makeArray(one.customerId),
        customerName: makeArray(one.customerName),
        customerAddress: makeArray(one.customerAddress),
        taxCode: makeArray(''),
        deliveryUnit: makeArray(''),
        submitter: makeArray(''),
        submitAccount: makeArray(''),
        submitReason: makeArray(''),
        reason: makeArray(one.orderCode),
        isNote: makeArray('Không'),
        discountRates: makeArray(''),
        discountAmounts: makeArray(''),
        discountAccount: makeArray(''),
        exportTaxPrice: makeArray(''),
        exportTaxRate: makeArray(''),
        exportTaxAmount: makeArray(''),
        exportTaxAccount: makeArray(''),
        otherTaxRate: makeArray(''),
        vatDeclaration: makeArray(''),
        costAccount: makeArray('131'),
        revenueAccount: makeArray('5111'),
        vatAccount: makeArray('33311'),
        capitalAccount: makeArray('632'),
        capitalPrice: makeArray(''),
        capitalAmount: makeArray(''),
        warehouseAccount: makeArray('15611'),
        warehouseCode: makeArray(one.warehouseCode),
        consignedGoods: makeArray(''),
        notUpdatedExportPrice: makeArray('Không chọn'),
        paidByCashOrLoyalty: makeArray(one.paidByCashOrLoyalty ? 'Y' : 'N'),
        productNames: filteredIndexes.map((index) => one.productNames[index]),
        // eslint-disable-next-line no-nested-ternary
        productCodes: filteredIndexes.map((index) => (one.productCodes[index] ? Number.isNaN(Number(one.productCodes[index])) ? one.productCodes[index] : Number(one.productCodes[index]) : '')),
        productGroups: filteredIndexes.map((index) => one.productGroups[index]),
        unitMeasurements: filteredIndexes.map((index) => one.unitMeasurements[index]),
        vatRate: filteredIndexes.map((index) => `${Number(one.vatRates[index]) * 100} %`),
        quantities: filteredIndexes.map((index) => (one.quantities[index]?.length ? Number(one.quantities[index]) : '')),
        lotNumbers: filteredIndexes.map((index) => one.lotNumbers[index]),
        expDates: filteredIndexes.map((index) => (one.expDates[index] ? moment(one.expDates[index]).tz(this.timezone).format('DD-MM-YYYY') : '')),
        prices: filteredIndexes.map((index) => (one.prices[index]?.length ? Number(one.prices[index]) : '')),
        amounts: filteredIndexes.map((index) => (one.amounts[index]?.length ? Number(one.amounts[index]) : '')),
        vatAmounts: filteredIndexes.map((index) => (one.vatAmounts[index]?.length ? Number(one.vatAmounts[index]) : '')),
        sale: filteredIndexes.map((index) => (Number(one.prices[index]) > 0 ? 'Không' : 'Có')),
      };

      return mapKeys(data, mapping);
    }).filter((one) => one);

    return {
      data: mappedResult,
      fullLength: result.length,
    };
  }

  async reportMisaType2(platformId: number, limit: number, offset: number, filter: FilterReportKioskParams, mapping: Record<string, string>, cashMethodId: number) {
    const result = await this.reportsRepository.reportMisa(platformId, limit, offset, filter);

    const mappedResult = result.map((one) => {
      const doesContainService = one.productGroups.some((productGroup) => productGroup === PRODUCT_GROUPS.SERVICE);

      const filteredIndexes = (one.paidByCashOrLoyalty && doesContainService && !one.referenceCode?.startsWith('SOR'))
        ? one.productNames.map((productName, index) => (productName !== 'KM' && productName !== 'KM0'
          && one.productGroups[index] !== PRODUCT_GROUPS.SERVICE ? index : -1)).filter((index) => index !== -1) : one.productNames.map((_, index) => index);

      const makeArray = (data: any) => Array.from({ length: filteredIndexes.length }).map(() => data);

      const numericPayments: Record<string, number> = Object.entries(one.payments).reduce(
        (acc, [key, value]) => {
          const numberValue = Number(value);
          acc[key] = Number.isNaN(numberValue) ? 0 : numberValue; // Kiểm tra NaN
          return acc;
        },
        {} as Record<string, number>,
      );

      // Kiểm tra nếu orderCode chứa "SOR" và chuyển tất cả numericPayments thành số âm
      if (one.orderCode.includes('SOR')) {
        Object.keys(numericPayments).forEach((key) => {
          numericPayments[key] *= -1;
        });
      }

      if (!filteredIndexes.length) return null;
      const data = {
        ...one,
        salesMethod: makeArray('Bán hàng hóa trong nước'),
        paymentMethod: makeArray('Chưa thu tiền'),
        attachedWarehouseExport: makeArray('Có'),
        attachedInvoice: makeArray('Có'),
        issuedInvoice: makeArray('Đã lập'),
        accountingDate: makeArray(one.orderPaidAt ? moment(one.orderPaidAt).tz(this.timezone).format('DD-MM-YYYY') : ''),
        documentDate: makeArray(one.orderPaidAt ? moment(one.orderPaidAt).tz(this.timezone).format('DD-MM-YYYY') : ''),
        documentCode: makeArray(one.orderCode),
        exportCode: makeArray(''),
        contractCode: makeArray(''),
        contractSymbol: makeArray(''),
        invoiceCode: makeArray(''),
        invoiceDate: makeArray(''),
        customerId: makeArray(one.customerId),
        customerName: makeArray(one.customerName),
        customerAddress: makeArray(one.customerAddress),
        taxCode: makeArray(''),
        deliveryUnit: makeArray(''),
        submitter: makeArray(''),
        submitAccount: makeArray(''),
        submitReason: makeArray(''),
        reason: makeArray(one.orderCode),
        isNote: makeArray('Không'),
        discountRates: makeArray(''),
        discountAmounts: makeArray(''),
        discountAccount: makeArray(''),
        exportTaxPrice: makeArray(''),
        exportTaxRate: makeArray(''),
        exportTaxAmount: makeArray(''),
        exportTaxAccount: makeArray(''),
        otherTaxRate: makeArray(''),
        vatDeclaration: makeArray(''),
        costAccount: makeArray('131'),
        revenueAccount: makeArray('5111'),
        vatAccount: makeArray('33311'),
        capitalAccount: makeArray('632'),
        capitalPrice: makeArray(''),
        capitalAmount: makeArray(''),
        warehouseAccount: makeArray('15611'),
        warehouseCode: makeArray(one.warehouseCode),
        consignedGoods: makeArray(''),
        notUpdatedExportPrice: makeArray('Không chọn'),
        paidByCashOrLoyalty: makeArray(one.paidByCashOrLoyalty ? 'Y' : 'N'),
        productNames: filteredIndexes.map((index) => one.productNames[index]),
        // eslint-disable-next-line no-nested-ternary
        productCodes: filteredIndexes.map((index) => (one.productCodes[index] ? Number.isNaN(Number(one.productCodes[index])) ? one.productCodes[index] : Number(one.productCodes[index]) : '')),
        productGroups: filteredIndexes.map((index) => one.productGroups[index]),
        unitMeasurements: filteredIndexes.map((index) => one.unitMeasurements[index]),
        vatRate: filteredIndexes.map((index) => `${Number(one.vatRates[index]) * 100} %`),
        quantities: filteredIndexes.map((index) => (one.quantities[index]?.length ? Number(one.quantities[index]) : '')),
        lotNumbers: filteredIndexes.map((index) => one.lotNumbers[index]),
        expDates: filteredIndexes.map((index) => (one.expDates[index] ? moment(one.expDates[index]).tz(this.timezone).format('DD-MM-YYYY') : '')),
        prices: filteredIndexes.map((index) => (one.prices[index]?.length ? Number(one.prices[index]) : '')),
        amounts: filteredIndexes.map((index) => (one.amounts[index]?.length ? Number(one.amounts[index]) : '')),
        vatAmounts: filteredIndexes.map((index) => (one.vatAmounts[index]?.length ? Number(one.vatAmounts[index]) : '')),
        sale: filteredIndexes.map((index) => (Number(one.prices[index]) > 0 ? 'Không' : 'Có')),
        ...(numericPayments as Record<string, number>),
        [`P${cashMethodId}`]: one.paidByCashOrLoyalty ?
          (filteredIndexes.map((index) => one.amounts[index]).reduce((acc, curr) => acc + Number(curr), 0)
            + filteredIndexes.map((index) => one.vatAmounts[index]).reduce((acc, curr) => acc + Number(curr), 0))
          : numericPayments[`P${cashMethodId}`],
      };

      return mapKeys(data, mapping);
    }).filter((one) => one);

    return {
      data: mappedResult,
      fullLength: result.length,
    };
  }

  async reportStaffCommissionByOrder(
    platformId: number,
    filter: FilterStaffCommissionByOrderParams,
    limit: number,
    offset: number,
  ) {
    const result = await this.reportsRepository.reportStaffCommissionByOrder(platformId, filter, limit, offset);
    return result.map((one) => mapKeys({
      ...one,
      orderType: one.orderType === OrderType.SO ? 'Bán hàng' : 'Trả hàng',
      commissionRate: one.commissionRate != null ? one.commissionRate * 100 : null,
      dateCreatedAt: formatTimestampToDate(one.dateCreatedAt),
    }, STAFF_COMMISSION_BY_ORDER_MAPPING));
  }

  async reportStaffCommissionByOrderGroupStaff(platformId: number, filter: FilterStaffCommissionByOrderDto, limit: number, offset: number) {
    const result = await this.reportsRepository.reportStaffCommissionByOrderGroupStaff(platformId, filter, limit, offset);

    return result?.map((one) => mapKeys(one, STAFF_COMMISSION_BY_ORDER_GROUP_STAFF_MAPPING));
  }

  async reportStaffCommissionByOrderGroupProduct(platformId: number, filter: FilterStaffCommissionByOrderDto, limit: number, offset: number) {
    const result = await this.reportsRepository.reportStaffCommissionByOrderGroupProduct(platformId, filter, limit, offset);
    return result.map((item) => mapKeys({
      createdById: item.createdById,
      createdByName: item.createdByName,
      createdByTitleName: item.createdByTitleName,
      branchName: item.branchName,
      productId: item.productId,
      productName: item.productName,
      uomName: item.uomName,
      price: item.price,
      commissionRate: item.commissionRate != null ? item.commissionRate * 100 : null,
      commissionReceived: item._sum.commissionReceived,
      quantity: item._sum.quantity,
      commissionCash: item._sum.commissionCash,
    }, STAFF_COMMISSION_BY_ORDER_GROUP_PRODUCT_MAPPING));
  }

  async reportFirstOrderCommissions(params: FilterReportFirstOrderCommissionsParams) {
    // from start day of yesterday from 00:00:00
    const from = new Date();
    from.setDate(from.getDate() - 1);
    from.setHours(0, 0, 0, 0);

    // to end day of yesterday 23:59:59 (< 00:00:00 today)
    const to = new Date();
    to.setHours(0, 0, 0, 0);

    const data = await this.reportsRepository.findFirstOrderCommissions({
      limit: params.limit,
      offset: params.offset,
      platformId: params.platformId,
      titleIds: params.titleIds,
      staffIds: params.staffIds,
      branchIds: params.branchIds,
      search: params.search,
      from: params.from ?? from,
      to: params.to ?? to,
    });

    const formattedData = data.map((one, index) => mapKeys({
      ...one,
      index: params.offset + index + 1,
      orderPaidAt: this.formatDate(one.orderPaidAt),
      hasVipService: one.hasVipService ? 'Có' : 'Không',
    }, FIRST_ORDER_COMMISSION_MAPPING));

    return formattedData;
  }

  async reportFirstVipPurchaseGroup(platformId: number, filter: FilterVipPurchaseGroupParams, offset: number, limit: number) {
    const data = await this.reportsRepository.reportVipPurchaseGroup(platformId, REPORT_TYPES.REPORT_TYPE_3.code, filter, offset, limit);

    const commissionService = await this.vipTypeRepository.findAll(platformId);
    const vipServiceTypes = commissionService.reduce((acc, item) => {
      acc[item.name] = item.name;
      return acc;
    }, {});

    const staticMapping = {
      customerId: FIRST_VIP_PURCHASE.customerId,
      customerName: FIRST_VIP_PURCHASE.customerName,
      orderCode: FIRST_VIP_PURCHASE.orderCode,
      paymentDate: FIRST_VIP_PURCHASE.paymentDate,
      branchName: FIRST_VIP_PURCHASE.branchName,
      manager: FIRST_VIP_PURCHASE.manager,
      vipConsultant: FIRST_VIP_PURCHASE.vipConsultant,
      ...vipServiceTypes,
      bonusAmount: FIRST_VIP_PURCHASE.bonusAmount,
    };

    return data.map((item) => {
      const services = Object.keys(vipServiceTypes).reduce((acc, serviceType) => {
        const existsInDetails = item.commissionDetails.some((detail) => detail.vipServiceType.name === serviceType);
        acc[serviceType] = existsInDetails ? 'Có' : 'Không';
        return acc;
      }, {});

      const managers = item.assignedStaffs
        .filter((staff) => staff.role === AssignedRole.MANAGER)
        .map((staff) => `${staff.staffName} - ${staff.titleName}`);
      const vipConsultants = item.assignedStaffs
        .filter((staff) => staff.role === AssignedRole.VIP_CONSULTANT)
        .map((staff) => `${staff.staffName} - ${staff.titleName}`);

      const record = {
        customerId: item.customerId,
        customerName: item.customerName,
        orderCode: item.orderCode,
        paymentDate: moment(item.paymentDate).tz(this.timezone).format('DD/MM/YYYY HH:mm'),
        branchName: item.branchName,
        manager: managers.join(', '),
        vipConsultant: vipConsultants.join(', '),
        ...services,
        bonusAmount: item.bonusAmount,
      };

      return mapKeys(record, staticMapping);
    });
  }

  async reportRepeatVipPurchaseGroup(platformId: number, filter: FilterVipPurchaseGroupParams, offset: number, limit: number) {
    const data = await this.reportsRepository.reportVipPurchaseGroup(platformId, REPORT_TYPES.REPORT_TYPE_4.code, filter, offset, limit);

    const commissionService = await this.vipTypeRepository.findAll(platformId);
    const vipServiceTypes = commissionService.reduce((acc, item) => {
      acc[item.name] = item.name;
      return acc;
    }, {});

    const staticMapping = {
      customerId: REPEATE_VIP_PURCHASE.customerId,
      customerName: REPEATE_VIP_PURCHASE.customerName,
      orderCode: REPEATE_VIP_PURCHASE.orderCode,
      paymentDate: REPEATE_VIP_PURCHASE.paymentDate,
      branchName: REPEATE_VIP_PURCHASE.branchName,
      manager: REPEATE_VIP_PURCHASE.manager,
      title: REPEATE_VIP_PURCHASE.title,
      ...vipServiceTypes,
      bonusAmount: REPEATE_VIP_PURCHASE.bonusAmount,
    };

    return data.map((item) => {
      const numberOfStaff = item.assignedStaffs.length;
      const services = Object.keys(vipServiceTypes).reduce((acc, serviceType) => {
        const existsInDetails = item.commissionDetails.some((detail) => detail.vipServiceType.name === serviceType);
        acc[serviceType] = Array(numberOfStaff).fill(existsInDetails ? 'Có' : 'Không');
        return acc;
      }, {});
      const managers = item.assignedStaffs.map((staff) => staff.staffName);
      const titles = item.assignedStaffs.map((staff) => staff.titleName);

      const record = {
        customerId: item.customerId,
        customerName: item.customerName,
        orderCode: item.orderCode,
        paymentDate: moment(item.paymentDate).tz(this.timezone).format('DD/MM/YYYY HH:mm'),
        branchName: item.branchName,
        manager: managers,
        title: titles,
        ...services,
        bonusAmount: Array(numberOfStaff).fill(item.bonusAmount),
      };

      return mapKeys(record, staticMapping);
    });
  }

  async reportGeneralPharmacist(platformId: number, filter: FilterGeneralPharmacistParams, offset: number, limit: number) {
    const titles = await this.reportsRepository.findCommissionTitleByReportCode(platformId, REPORT_TYPES.TOTAL_COMMISSION_PHARMACIST.code);
    if (titles.length) {
      filter.titleIds = titles.map((title) => title.titleId);
    }
    const data = await this.reportsRepository.findReportGeneralPharmacist(platformId, filter, offset, limit);

    return data?.map((item) => mapKeys(item, GENERAL_PHARMACIST));
  }

  async reportGeneralSale(platformId: number, filter: FilterGeneralPharmacistParams, offset: number, limit: number) {
    const titles = await this.reportsRepository.findCommissionTitleByReportCode(platformId, REPORT_TYPES.TOTAL_COMMISSION_SALE.code);
    if (titles.length) {
      filter.titleIds = titles.map((title) => title.titleId);
    }
    const data = await this.reportsRepository.findReportGeneralSale(platformId, filter, offset, limit);

    return data?.map((item) => mapKeys(item, GENERAL_SALE));
  }

  /**
   * View detail report
   */
  async viewReportStaffCommissionByOrder(
    platformId: number,
    filter: FilterStaffCommissionByOrderParams,
    page: number,
    pageSize: number,
  ) {
    const result = await this.reportsRepository.reportStaffCommissionByOrder(
      platformId,
      filter,
      pageSize,
      (page - 1) * pageSize,
    );
    const total = await this.reportsRepository.countReportStaffCommissionByOrder(platformId, filter);

    const updatedResult = result.map((one) => mapKeys({
      ...one,
      customerId: String(one.customerId),
      createdById: String(one.createdById),
      commissionRate: one.commissionRate ? one.commissionRate * 100 : 0,
      orderType: one.orderType === OrderType.SO ? 'Bán hàng' : 'Trả hàng',
      dateCreatedAt: formatTimestampToDate(one.dateCreatedAt),
    }, STAFF_COMMISSION_BY_ORDER_MAPPING));

    return makePaginationResponse(updatedResult, page, pageSize, total);
  }

  async sumReportStaffCommissionByOrder(
    platformId: number,
    filter: FilterStaffCommissionByOrderParams,
  ) {
    const result = await this.reportsRepository.sumReportStaffCommissionByOrder(
      platformId,
      filter,
    );

    return result._sum.commissionReceived;
  }

  async viewReportStaffCommissionByOrderGroupStaff(
    platformId: number,
    filter: FilterStaffCommissionByOrderDto,
    page: number,
    pageSize: number,
  ) {
    const result = await this.reportsRepository.viewReportStaffCommissionByOrderGroupStaff(
      platformId,
      filter,
      pageSize,
      (page - 1) * pageSize,
    );
    const count = await this.reportsRepository.countReportStaffCommissionByOrderGroupStaff(
      platformId,
      filter,
    );

    return makePaginationResponse(result?.map((one) => mapKeys({ ...one, createdById: String(one.createdById) }, STAFF_COMMISSION_BY_ORDER_GROUP_STAFF_MAPPING)), page, pageSize, Number(count));
  }

  async sumReportStaffCommissionByOrderGroupStaff(
    platformId: number,
    filter: FilterStaffCommissionByOrderDto,
  ) {
    const result = await this.reportsRepository.sumReportStaffCommissionByOrderGroupStaff(
      platformId,
      filter,
    );

    return result.reduce((sum, item) => sum + item._sum.commissionReceived, 0);
  }

  async viewReportStaffCommissionByOrderGroupProduct(platformId: number, filter: FilterStaffCommissionByOrderDto, page: number, pageSize: number) {
    const data = await this.reportsRepository.reportStaffCommissionByOrderGroupProduct(
      platformId,
      filter,
      pageSize,
      (page - 1) * pageSize,
    );

    const result = data.map((item) => mapKeys({
      createdById: String(item.createdById),
      createdByName: item.createdByName,
      createdByTitleName: item.createdByTitleName,
      branchName: item.branchName,
      productId: item.productId,
      productName: item.productName,
      uomName: item.uomName,
      price: item.price,
      commissionRate: item.commissionRate != null ? item.commissionRate * 100 : null,
      commissionReceived: item._sum.commissionReceived,
      quantity: item._sum.quantity,
      commissionCash: item._sum.commissionCash,
    }, STAFF_COMMISSION_BY_ORDER_GROUP_PRODUCT_MAPPING));

    const total = await this.reportsRepository.countReportStaffCommissionByOrderGroupProduct(platformId, filter);

    return makePaginationResponse(result, page, pageSize, total?.length ?? 0);
  }

  async sumReportStaffCommissionByOrderGroupProduct(platformId: number, filter: FilterStaffCommissionByOrderDto) {
    const result = await this.reportsRepository.sumReportStaffCommissionByOrderGroupProduct(
      platformId,
      filter,
    );

    return result?._sum?.commissionReceived ?? 0;
  }

  async viewReportClinic(platformId: number, filter: FilterClinicParams, page: number, pageSize: number) {
    const data = await this.reportsRepository.reportClinicUsage(platformId, filter, pageSize, (page - 1) * pageSize);
    const result = data.map((one) => mapKeys({
      ...one,
      customerId: String(one.customerId),
      dateCreated: formatTimestampToDate(one.dateCreated),
      startTime: formatTimestampToDate(one.startTime, 'time'),
      endTime: formatTimestampToDate(one.endTime, 'time'),
    }, VIEW_CLINIC_MAPPING));
    const total = await this.reportsRepository.countReportClinicUsage(platformId, filter);

    return makePaginationResponse(result, page, pageSize, total);
  }

  async sumReportClinic(platformId: number, filter: FilterClinicParams) {
    const result = await this.reportsRepository.sumReportClinicUsage(platformId, filter);
    const approvedResult = await this.reportsRepository.sumReportClinicUsage(platformId, { ...filter, isApproved: true });

    return {
      commissionReceived: result?._sum?.commissionReceived ?? 0,
      averageCompletionTime: filter.isApproved === undefined ? result?._sum?.averageCompletionTime?.toFixed(2) ?? 0 : 0,
      totalApproved: filter.isApproved === undefined ? approvedResult?._sum?.commissionReceived ?? 0 : undefined,
    };
  }

  async viewReportStaffClinic(platformId: number, filter: FilterClinicParams, page: number, pageSize: number) {
    const {
      reportClinicUsage,
      shifts,
    } = await this.reportsRepository.reportStaffClinicUsageByShift(platformId, filter, pageSize, (page - 1) * pageSize);
    const count = await this.reportsRepository.countReportStaffClinicUsageByShift(platformId, filter);

    const result = reportClinicUsage.map((item) => {
      const { createdById } = item;
      const userShifts = shifts.filter((shift) => shift.staffId === createdById && item.branchId === shift.branchId);

      let totalShiftHours = 0;
      userShifts.forEach(({ shift }) => {
        const start = moment(shift.start);
        const end = moment(shift.end);
        const diffHours = end.diff(start, 'hours', true);
        totalShiftHours += diffHours;
      });

      totalShiftHours = Math.abs(totalShiftHours);

      return {
        createdById: String(item.createdById),
        createdByName: item.createdByName,
        createdByTitleName: item.createdByTitleName,
        branchName: item.branchName,
        dateCreated: item.dateCreated,
        totalTimeHours: item?.totalTimeHours,
        totalAverageCompletionTime: item?.totalCompletionTime,
        totalShiftHours,
        totalPerformance: item?.totalTimeHours != null ? Math.round((item.totalTimeHours / totalShiftHours) * 100) : null,
        totalCustomer: item.totalCustomer,
        totalQuantity: item.totalQuantity,
        totalCommission: item.totalCommission,
        totalCommissionByCustomer: item.totalCommissionReceived - item.totalCommission,
        totalCommissionReceived: item.totalCommissionReceived,
      };
    });

    return makePaginationResponse(result.map((one) => mapKeys(one, CLINIC_STAFF_MAPPING)), page, pageSize, count);
  }

  async sumReportStaffClinic(platformId: number, filter: FilterClinicParams) {
    const result = await this.reportsRepository.sumReportStaffClinicUsageByShift(platformId, filter);

    return {
      commissionReceived: result?._sum?.commissionReceived ?? 0,
      averageCompletionTime: result?._sum?.averageCompletionTime ? result._sum.averageCompletionTime.toFixed(2) : 0,
    };
  }

  async viewReportGeneralSale(platformId: number, filter: FilterGeneralPharmacistParams, page: number, pageSize: number) {
    const titles = await this.reportsRepository.findCommissionTitleByReportCode(platformId, REPORT_TYPES.TOTAL_COMMISSION_SALE.code);
    if (titles.length) {
      filter.titleIds = titles.map((title) => title.titleId);
    }
    const data = await this.reportsRepository.findReportGeneralSale(platformId, filter, (page - 1) * pageSize, pageSize);
    const count = await this.reportsRepository.countReportGeneralSale(platformId, filter);

    return makePaginationResponse(data?.map((item) => mapKeys({
      id: String(item.id),
      name: item.name,
      branchName: item.branchName,
      totalVipServiceCommissionAmount: Number(item.totalVipServiceCommissionAmount ?? 0),
      totalCommissionBelow400k: Number(item.totalCommissionBelow400k ?? 0),
      totalCommission400kTo800k: Number(item.totalCommission400kTo800k ?? 0),
      totalCommissionAbove800k: Number(item.totalCommissionAbove800k ?? 0),
      totalFirstOrder: Number(item.totalFirstOrder ?? 0),
      totalSalesBonus: Number(item.totalSalesBonus ?? 0),
      totalBonusType3: Number(item.totalBonusType3 ?? 0),
      totalBonusType4: Number(item.totalBonusType4 ?? 0),
      totalBonus: Number(item.totalBonus ?? 0),
      countVipServiceOrders: Number(item.countVipServiceOrders ?? 0),
      countOrdersBelow400k: Number(item.countOrdersBelow400k ?? 0),
      countOrders400kTo800k: Number(item.countOrders400kTo800k ?? 0),
      countOrdersAbove800k: Number(item.countOrdersAbove800k ?? 0),
    }, GENERAL_SALE)), page, pageSize, Number(count?.[0]?.totalCount ?? 0));
  }

  async sumReportGeneralSale(platformId: number, filter: FilterGeneralPharmacistParams) {
    const result = await this.reportsRepository.sumReportGeneralSale(platformId, filter);

    return Number(result?.grandTotalBonus ?? 0);
  }

  async viewReportGeneralPharmacist(platformId: number, filter: FilterGeneralPharmacistParams, page: number, pageSize: number) {
    const titles = await this.reportsRepository.findCommissionTitleByReportCode(platformId, REPORT_TYPES.TOTAL_COMMISSION_PHARMACIST.code);
    if (titles.length) {
      filter.titleIds = titles.map((title) => title.titleId);
    }
    const data = await this.reportsRepository.findReportGeneralPharmacist(platformId, filter, (page - 1) * pageSize, pageSize);
    const count = await this.reportsRepository.countReportGeneralPharmacist(platformId, filter);

    return makePaginationResponse(data?.map((item) => mapKeys({
      id: String(item.id),
      name: item.name,
      branchName: item.branchName,
      countFirstOrder: Number(item.countFirstOrder),
      totalBonusType1: Number(item.totalBonusType1),
      totalSalesBonus: Number(item.totalSalesBonus),
      totalBonusType3: Number(item.totalBonusType3),
      totalBonusType4: Number(item.totalBonusType4),
      totalBonus: Number(item.totalBonus),
    }, GENERAL_PHARMACIST)), page, pageSize, Number(count?.[0].totalCount ?? 0));
  }

  async sumReportGeneralPharmacist(platformId: number, filter: FilterGeneralPharmacistParams) {
    const result = await this.reportsRepository.sumReportGeneralPharmacist(platformId, filter);

    return Number(result.totalBonus ?? 0);
  }

  async viewReportCommissionRevenueConsultant(
    platformId: number,
    codeReport: string,
    filter: FilterReportServiceCommissionRevenueConsultantParams,
    page: number,
    pageSize: number,
  ) {
    const reportType = await this.reportsRepository.getReportType(platformId, codeReport);

    const consultorTitleIds = reportType?.reportServiceCommissionTitle?.map(({ titleId }) => titleId);

    const result = await this.reportsRepository.reportCommissionRevenueConsultant(
      platformId,
      { ...filter, consultorTitleIds },
      pageSize,
      (page - 1) * pageSize,
    );
    const total = await this.reportsRepository.countReportCommissionRevenueConsultant(
      platformId,
      { ...filter, consultorTitleIds },
    );

    return makePaginationResponse(result.map((one) => mapKeys({
      ...one,
      commissionRate: Number(one.commissionRate) * 100,
      commissionCash: Number(one.commissionCash),
      productQuantity: Number(one.productQuantity),
      unitCommission: Number(one.unitCommission),
      totalUnitCommission: Number(one.totalUnitCommission),
      commissionAmount: Number(one.commissionAmount),
      customerId: String(one.customerId),
    }, COMMISSION_REVENUE_CONSULTANT_MAPPING)), page, pageSize, total);
  }

  async sumReportCommissionRevenueConsultant(platformId: number, codeReport: string, filter: FilterReportServiceCommissionRevenueConsultantParams) {
    const reportType = await this.reportsRepository.getReportType(platformId, codeReport);

    const consultorTitleIds = reportType?.reportServiceCommissionTitle?.map(({ titleId }) => titleId);

    const result = await this.reportsRepository.sumReportCommissionRevenueConsultant(platformId, { ...filter, consultorTitleIds });

    return {
      commissionReceived: result._sum.commissionAmount,
      totalUnitCommission: result._sum.totalUnitCommission,
    };
  }

  async viewReportFirstOrderCommissions(params: FilterReportFirstOrderCommissionsParams, page: number, pageSize: number) {
    const data = await this.reportsRepository.findFirstOrderCommissions({
      limit: pageSize,
      offset: (page - 1) * pageSize,
      platformId: params.platformId,
      titleIds: params.titleIds,
      staffIds: params.staffIds,
      from: params.from,
      to: params.to,
      search: params.search,
    });
    const { total } = await this.reportsRepository.countFirstOrderCommissions(params);

    const formattedData = data.map((one, index) => mapKeys({
      ...one,
      vipServiceProducts: (one.vipServiceProducts as ({ productName: string }[]))?.map((item) => item.productName)?.join(', '),
      customerId: String(one.customerId),
      index: (page - 1) * pageSize + index + 1,
      orderPaidAt: this.formatDate(one.orderPaidAt),
      hasVipService: one.hasVipService,
    }, FIRST_ORDER_COMMISSION_MAPPING));

    return makePaginationResponse(formattedData, page, pageSize, Number(total ?? 0));
  }

  async sumReportFirstOrderCommissions(params: FilterReportFirstOrderCommissionsParams, page: number, pageSize: number) {
    const data = await this.reportsRepository.sumFirstOrderCommissions({
      limit: pageSize,
      offset: (page - 1) * pageSize,
      platformId: params.platformId,
      titleIds: params.titleIds,
      staffIds: params.staffIds,
      from: params.from,
      to: params.to,
      search: params.search,
    });

    return data?._sum?.totalCommissionAmount ?? 0;
  }

  async viewReportFirstVipPurchaseGroup(platformId: number, filter: FilterVipPurchaseGroupParams, page: number, pageSize: number) {
    const data = await this.reportsRepository.reportVipPurchaseGroup(platformId, REPORT_TYPES.REPORT_TYPE_3.code, filter, (page - 1) * pageSize, pageSize);

    const commissionService = await this.vipTypeRepository.findAll(platformId);
    const vipServiceTypes = commissionService.reduce((acc, item) => {
      acc[item.name] = item.name;
      return acc;
    }, {});

    const staticMapping = {
      customerId: FIRST_VIP_PURCHASE.customerId,
      customerName: FIRST_VIP_PURCHASE.customerName,
      orderCode: FIRST_VIP_PURCHASE.orderCode,
      paymentDate: FIRST_VIP_PURCHASE.paymentDate,
      branchName: FIRST_VIP_PURCHASE.branchName,
      manager: FIRST_VIP_PURCHASE.manager,
      vipConsultant: FIRST_VIP_PURCHASE.vipConsultant,
      ...vipServiceTypes,
      bonusAmount: FIRST_VIP_PURCHASE.bonusAmount,
    };

    const result = data.map((item) => {
      const services = Object.keys(vipServiceTypes).reduce((acc, serviceType) => {
        const existsInDetails = item.commissionDetails.some((detail) => detail.vipServiceType.name === serviceType);
        acc[serviceType] = existsInDetails;
        return acc;
      }, {});

      const managers = item.assignedStaffs
        .filter((staff) => staff.role === AssignedRole.MANAGER)
        .map((staff) => `${staff.staffName} - ${staff.titleName}`);
      const vipConsultants = item.assignedStaffs
        .filter((staff) => staff.role === AssignedRole.VIP_CONSULTANT)
        .map((staff) => `${staff.staffName} - ${staff.titleName}`);

      const record = {
        customerId: String(item.customerId),
        customerName: item.customerName,
        orderCode: item.orderCode,
        paymentDate: moment(item.paymentDate).tz(this.timezone).format('DD/MM/YYYY HH:mm'),
        branchName: item.branchName,
        manager: managers.join(', '),
        vipConsultant: vipConsultants.join(', '),
        ...services,
        bonusAmount: item.bonusAmount,
      };

      return mapKeys(record, staticMapping);
    });

    const total = await this.reportsRepository.countReportVipPurchaseGroup(platformId, REPORT_TYPES.REPORT_TYPE_3.code, filter);

    return makePaginationResponse(result, page, pageSize, total);
  }

  async sumReportVipPurchaseGroup(platformId: number, type: string, filter: FilterVipPurchaseGroupParams) {
    const data = await this.reportsRepository.sumReportVipPurchaseGroup(platformId, type, filter);

    return data?._sum?.bonusAmount ?? 0;
  }

  async viewReportRepeatVipPurchaseGroup(platformId: number, filter: FilterVipPurchaseGroupParams, page: number, pageSize: number) {
    const data = await this.reportsRepository.reportVipPurchaseGroup(platformId, REPORT_TYPES.REPORT_TYPE_4.code, filter, (page - 1) * pageSize, pageSize);

    const commissionService = await this.vipTypeRepository.findAll(platformId);
    const vipServiceTypes = commissionService.reduce((acc, item) => {
      acc[item.name] = item.name;
      return acc;
    }, {});

    const staticMapping = {
      customerId: REPEATE_VIP_PURCHASE.customerId,
      customerName: REPEATE_VIP_PURCHASE.customerName,
      orderCode: REPEATE_VIP_PURCHASE.orderCode,
      paymentDate: REPEATE_VIP_PURCHASE.paymentDate,
      branchName: REPEATE_VIP_PURCHASE.branchName,
      manager: REPEATE_VIP_PURCHASE.manager,
      title: REPEATE_VIP_PURCHASE.title,
      ...vipServiceTypes,
      bonusAmount: REPEATE_VIP_PURCHASE.bonusAmount,
    };

    const result = data.map((item) => {
      const services = Object.keys(vipServiceTypes).reduce((acc, serviceType) => {
        const existsInDetails = item.commissionDetails.some((detail) => detail.vipServiceType.name === serviceType);
        acc[serviceType] = existsInDetails;
        return acc;
      }, {});
      const managers = item.assignedStaffs.map((staff) => staff.staffName);
      const titles = item.assignedStaffs.map((staff) => staff.titleName);

      const record = {
        customerId: String(item.customerId),
        customerName: item.customerName,
        orderCode: item.orderCode,
        paymentDate: moment(item.paymentDate).tz(this.timezone).format('DD/MM/YYYY HH:mm'),
        branchName: item.branchName,
        manager: managers.join(', '),
        title: titles.join(', '),
        ...services,
        bonusAmount: item.bonusAmount,
      };

      return mapKeys(record, staticMapping);
    });

    const total = await this.reportsRepository.countReportVipPurchaseGroup(platformId, REPORT_TYPES.REPORT_TYPE_4.code, filter);

    return makePaginationResponse(result, page, pageSize, total);
  }

  async reportProductRepurchaseReminder(
    platformId: number,
    filter: FilterReportProductRepurchaseReminderParams,
    offset: number,
    limit: number,
  ) {
    const result = await this.reportsRepository.getReportProductRepurchaseReminder(platformId, filter, offset, limit);

    return result?.map((item, index) => {
      const data = {
        ...item,
        index: index + 1,
        customerId: String(item.customerId),
        lastPurchaseDate: moment(item.lastPurchaseDate).tz(TIMEZONE_VN).format('DD/MM/YYYY'),
      };

      return mapKeys(data, PRODUCT_REPURCHASE_REMINDER_MAPPING);
    });
  }

  private async getTodayRevenueSummary(platformId: number, branchIds?: number[]) {
    const [revenue, customer] = await Promise.all([
      this.reportsRepository.calculateRevenueByDay(platformId, branchIds),
      this.reportsRepository.calculateCustomersByDay(platformId, branchIds),
    ]);

    return { revenue, customer };
  }

  private combineDataRevenueSummary(
    summaryData: {
      branchId: number,
      branchName: string,
      newCustomerCount: number,
      oldCustomerCount: number,
      totalAmount: number,
    }[],
    todayRevenue: { branchId: number, branchName: string, totalAmount: number }[],
    todayCustomer: { branchId: number, branchName: string, newCustomerCount: number, oldCustomerCount: number }[],
  ) {
    const combinedMap = new Map();

    summaryData.forEach((item) => {
      combinedMap.set(item.branchId, {
        branchId: item.branchId,
        branchName: item.branchName,
        newCustomerCount: Number(item.newCustomerCount),
        oldCustomerCount: Number(item.oldCustomerCount),
        totalAmount: Number(item.totalAmount),
      });
    });

    todayRevenue.forEach((item) => {
      if (combinedMap.has(item.branchId)) {
        const existing = combinedMap.get(item.branchId);
        existing.totalAmount += Number(item.totalAmount);
      } else {
        combinedMap.set(item.branchId, {
          branchId: item.branchId,
          branchName: item.branchName,
          newCustomerCount: 0,
          oldCustomerCount: 0,
          totalAmount: Number(item.totalAmount),
        });
      }
    });

    todayCustomer.forEach((item) => {
      if (combinedMap.has(item.branchId)) {
        const existing = combinedMap.get(item.branchId);
        existing.newCustomerCount += Number(item.newCustomerCount);
        existing.oldCustomerCount += Number(item.oldCustomerCount);
      } else {
        combinedMap.set(item.branchId, {
          branchId: item.branchId,
          branchName: item.branchName,
          newCustomerCount: Number(item.newCustomerCount),
          oldCustomerCount: Number(item.oldCustomerCount),
          totalAmount: 0,
        });
      }
    });

    return Array.from(combinedMap.values());
  }

  async viewReportSummary(platformId: number, filter: FilterReportSummaryParams) {
    if (!filter?.branchIds?.length) {
      const branches = await this.categoryRepository.getCategories(platformId, CategoryType.branch);

      filter.branchIds = branches.filter((branch) => branch.name !== TEST_BRANCH).map((branch) => branch.id);
    }

    const today = moment().tz(this.timezone);

    const fromDate = moment(filter.from).tz(this.timezone);
    const toDate = moment(filter.to).tz(this.timezone);

    filter.from = fromDate.toDate();
    filter.to = toDate.toDate();

    const isToday = today.valueOf() >= fromDate.valueOf() && today.valueOf() <= toDate.valueOf();

    const { revenue: todayRevenue, customer: todayCustomer } = await this.getTodayRevenueSummary(platformId, filter.branchIds);

    const summaryReport = await this.reportsRepository.getReportSummary(platformId, filter);
    const combinedData = this.combineDataRevenueSummary(summaryReport, isToday ? todayRevenue : [], isToday ? todayCustomer : []);

    return {
      totalAmount: combinedData.reduce((acc, item) => acc + Number(item.totalAmount), 0),
      totalAmountToday: todayRevenue.reduce((acc, item) => acc + Number(item.totalAmount), 0),
      totalCustomer: combinedData.reduce((acc, item) => acc + Number(item.newCustomerCount) + Number(item.oldCustomerCount), 0),
    };
  }

  async viewReportBranchRevenueSummary(platformId: number, filter: FilterReportBranchRevenueSummaryParams) {
    if (!filter?.branchIds?.length) {
      const branches = await this.categoryRepository.getCategories(platformId, CategoryType.branch);

      filter.branchIds = branches.filter((branch) => branch.name !== TEST_BRANCH).map((branch) => branch.id);
    }

    const today = moment().tz(this.timezone);

    const fromDate = moment(filter.from).tz(this.timezone);
    const toDate = moment(filter.to).tz(this.timezone);

    filter.from = fromDate.toDate();
    filter.to = toDate.toDate();

    const isToday = today.valueOf() >= fromDate.valueOf() && today.valueOf() <= toDate.valueOf();

    let todayRevenue: { branchId: number, branchName: string, totalAmount: number }[] = [];
    let todayCustomer: { branchId: number, branchName: string, newCustomerCount: number, oldCustomerCount: number }[] = [];
    if (isToday) {
      ({ revenue: todayRevenue, customer: todayCustomer } = await this.getTodayRevenueSummary(platformId, filter.branchIds));
    }

    const summaryReport = await this.reportsRepository.getReportSummary(platformId, filter);

    const combinedData = this.combineDataRevenueSummary(summaryReport, todayRevenue, todayCustomer);

    return combinedData;
  }

  async updateReportClinicUsage(id: number, data: UpdateServiceUsageDto) {
    const foundRecord = await this.reportsRepository.getReportClinicUsageById(id);
    if (!foundRecord) {
      throw new BaseException(Errors.REPORT.REPORT_CLINIC_USAGE_NOT_FOUND);
    }

    if (!this.isWithinAllowedTime(foundRecord.dateCreated)) {
      throw new BaseException(Errors.REPORT.REPORT_CLINIC_USAGE_NOT_ALLOWED_TIME);
    }

    return this.reportsRepository.updateReportClinicUsage(id, data);
  }

  private isWithinAllowedTime(givenDate: Date) {
    // Get the 11th of the next month in current timezone
    const deadline = moment.utc(givenDate).tz(this.timezone).clone()
      .add(1, 'month') // Move to the next month
      .startOf('month') // Start of the next month
      .date(11) // Set to the 11th
      .startOf('day'); // Start of the 11th day in current timezone

    const currentDate = moment.tz(this.timezone);

    // Compare if it's past the deadline
    return currentDate.isBefore(deadline);
  }

  async viewReportRevenueVariation(platformId: number, filter: FilterReportRevenueVariationParams) {
    if (!filter?.branchIds?.length) {
      const branches = await this.categoryRepository.getCategories(platformId, CategoryType.branch);

      filter.branchIds = branches.filter((branch) => branch.name !== TEST_BRANCH).map((branch) => branch.id);
    }

    const today = moment().toDate();

    const startOfToday = moment().startOf('day').toDate();

    const fromDate = filter.from;
    const toDate = filter.to;

    const isToday = today.valueOf() >= fromDate.valueOf() && today.valueOf() <= toDate.valueOf();

    const revenueVariationData = await this.reportsRepository.viewReportRevenueVariation(platformId, filter) as { startDate: Date, endDate: Date, amount: number }[];
    const formatDayInRevenueVariation = revenueVariationData.map((item) => {
      const { startDate, endDate } = item;

      return {
        startDate: (startDate <= fromDate && startDate <= toDate) ? fromDate : startDate,
        endDate: (endDate >= toDate && endDate >= fromDate) ? toDate : endDate,
        amount: item.amount,
      };
    });

    if (!isToday) {
      return formatDayInRevenueVariation;
    }

    const { revenue: todayRevenue } = await this.getTodayRevenueSummary(platformId, filter.branchIds);

    const totalRevenueToday = todayRevenue.reduce((acc, item) => acc + Number(item.totalAmount), 0);

    const todaySlot = formatDayInRevenueVariation.find((item) =>
      (item.startDate) <= startOfToday &&
      (item.endDate) >= startOfToday);

    if (todaySlot) {
      todaySlot.amount = Number(todaySlot.amount) + Number(totalRevenueToday);
    } else {
      formatDayInRevenueVariation.push({
        startDate: startOfToday,
        endDate: startOfToday,
        amount: totalRevenueToday,
      });
    }

    return formatDayInRevenueVariation;
  }

  async reportOrdersByBranchForAssignedStaff(
    platformId: number,
    filter: FilterReportOrdersByBranchForAssignedStaffParams,
    mapping: Record<string, string>,
  ) {
    const staffs = await this.reportsRepository.reportOrdersByBranchForAssignedStaff(platformId, filter);

    const allAssignedStaff = await this.prismaService.customerServiceStaffAssignment.findMany({
      distinct: ['staffId'],
      where: {
        platformId,
      },
      select: {
        staffId: true,
        staffName: true,
      },
      orderBy: {
        staffId: 'asc',
      },
    });

    const reportData = allAssignedStaff.map((staff) => {
      let totalOrderCount = 0n;

      const branchOrders = {};

      staffs.filter((item) => item.assignedStaffId === staff.staffId).map((item) => {
        totalOrderCount += BigInt(item.orderCount);
        branchOrders[`B${item.branchId}`] = item.orderCount;
        return item;
      });

      return {
        assignedStaffId: staff.staffId,
        assignedStaffName: staff.staffName,
        ...branchOrders,
        totalOrderCount,
      };
    });

    return reportData.map((item) => mapKeys(item, mapping));
  }

  async getReportsByUser(platformId: number, titleIds: number[], userId?: number) {
    let newTitleIds: number[] = titleIds;
    if (userId) {
      const getStaffByIdBody = new FindStaffByIdRequest({
        platformId,
        staffIds: [userId],
      });

      const getStaffById = this.authGrpcClient.findStaffById(getStaffByIdBody);

      const { staffs } = new FindStaffByIdResponse(await firstValueFrom(getStaffById));

      if (staffs?.[0]?.staffTitleId) { // TODO:
        newTitleIds = [staffs?.[0]?.staffTitleId];
      } else {
        return [];
      }
    }

    const reportTypes = await this.reportsRepository.getReportTypesByTitleIds(platformId, newTitleIds);
    return [
      ...new Set(
        reportTypes.flatMap((item) => item.report?.code || []),
      ),
    ];
  }

  async reportExportTransaction(platformId: number, filter: FilterExportTransactionsParams, offset: number, limit: number) {
    const { wareHouseIds, from, to } = filter;
    const request = new ExportWarehouseExportTransactionRequest({
      platformId,
      filter: {
        warehouseIds: wareHouseIds,
        from: from.toISOString(),
        to: to.toISOString(),
        offset,
        limit,
      },
    });

    const exportWarehouseExportTransaction = this.warehouseGrpcClient.exportWarehouseExportTransaction(request);
    const response = new ExportWarehouseExportTransactionResponse(await firstValueFrom(exportWarehouseExportTransaction));
    return response?.results?.map((item, index) => mapKeys({
      index,
      updatedAt: moment(item.updatedAt).tz(TIMEZONE_VN).format('DD/MM/YYYY'),
      sku: item.sku,
      productName: item.productName,
      uomName: item.uomName,
      warehouseName: item.warehouseName,
      stockZoneName: item.stockZoneName,
      typeName: item.typeName,
      quantity: item.quantity,
      barcode: item.barcode,
      lotNumber: item.lotNumber,
      code: item.code,
      requestCode: item.requestCode,
      requestReferenceCode: item.requestReferenceCode,
    }, EXPORT_TRANSACTION_MAPPING));
  }

  async reportImportTransaction(platformId: number, filter: FilterImportTransactionParams, offset: number, limit: number) {
    const { wareHouseIds, from, to } = filter;

    const request = new ExportWarehouseImportTransactionRequest({
      platformId,
      filter: {
        warehouseIds: wareHouseIds,
        from: from.toISOString(),
        to: to.toISOString(),
        offset,
        limit,
      },
    });
    const exportWarehouseImportTransaction = this.warehouseGrpcClient.exportWarehouseImportTransaction(request);
    const response = new ExportWarehouseImportTransactionResponse(await firstValueFrom(exportWarehouseImportTransaction));
    return response?.results?.map((item, index) => mapKeys({
      index: index + 1,
      updatedAt: moment(item.updatedAt).tz(TIMEZONE_VN).format('DD/MM/YYYY'),
      sku: item.sku,
      productName: item.productName,
      uomName: item.uomName,
      warehouseName: item.warehouseName,
      stockZoneName: item.stockZoneName,
      typeName: item.typeName,
      quantity: item.quantity,
      barcode: item.barcode,
      lotNumber: item.lotNumber,
      code: item.code,
      requestCode: item.requestCode,
      requestReferenceCode: item.requestReferenceCode,
    }, IMPORT_TRANSACTION_MAPPING));
  }

  async getEarliestArrivalTime(platformId: number) {
    return this.reportsRepository.getEarliestArrivalTime(platformId);
  }

  async getLatestArrivalTime(platformId: number) {
    return this.reportsRepository.getLatestArrivalTime(platformId);
  }

  getDateRange(startDate: Date, endDate: Date) {
    const startTime = moment.tz(startDate, this.timezone);
    const endTime = moment.tz(endDate, this.timezone);

    const dates: string[] = [];
    const currentDate = startTime.clone();
    while (currentDate.isSameOrBefore(endTime)) {
      dates.push(currentDate.clone().format('YYYY-MM-DD'));
      currentDate.add(1, 'days');
    }

    return dates;
  }

  async reportWarehouseInventory(platformId: number, filter: FilterWarehouseInventoryDto, offset: number, limit: number) {
    const warehouses = (await this.categoryRepository.getForTemplate(platformId, CategoryType.warehouse))
      .filter((item) => item.id !== filter.warehouseId);

    const orderedWarehouses = warehouses.sort((a, b) => {
      const aIndex = WAREHOUSE_ORDER_NAMES.indexOf(a.name);
      const bIndex = WAREHOUSE_ORDER_NAMES.indexOf(b.name);

      if (aIndex === -1) return 1;
      if (bIndex === -1) return -1;

      return aIndex - bIndex;
    });

    const branches = await this.categoryRepository.getForTemplate(platformId, CategoryType.branch);

    const orderedBranches = branches.sort((a, b) => {
      const aIsTest = a.name.toLowerCase().includes('test');
      const bIsTest = b.name.toLowerCase().includes('test');

      if (aIsTest && !bIsTest) return 1;
      if (!aIsTest && bIsTest) return -1;
      return 0;
    });

    const importTypes = (await this.categoryRepository.getForTemplate(platformId, CategoryType.import_type))
      .filter((item) => item.name !== ImportTypeNames.WAREHOUSE_TRANSFER && item.name !== ImportTypeNames.RETURNED_ORDER && item.name !== ImportTypeNames.ZONE_TRANSFER);
    const exportTypes = (await this.categoryRepository.getForTemplate(platformId, CategoryType.export_type))
      .filter((item) => item.name !== ExportTypeNames.WAREHOUSE_TRANSFER && item.name !== ExportTypeNames.SALES_ORDER && item.name !== ExportTypeNames.ZONE_TRANSFER);

    const response = await this.reportsRepository.reportWarehouseInventory(platformId, filter.warehouseId, filter.date, offset, limit);

    const allImportKeys = new Set<string>();
    importTypes.forEach((type) => {
      allImportKeys.add(type.name);
    });

    const allExportKeys = new Set<string>();
    exportTypes.forEach((type) => {
      allExportKeys.add(type.name);
    });

    const warehouseImportStructure = {
      [`Nhập ${ImportTypeNames.WAREHOUSE_TRANSFER}`]: orderedWarehouses.reduce((acc, warehouse) => ({
        ...acc,
        [`Kho ${warehouse.name}`]: '-',
      }), {}),
    };

    const warehouseExportStructure = {
      [`Xuất ${ExportTypeNames.WAREHOUSE_TRANSFER}`]: orderedWarehouses.reduce((acc, warehouse) => ({
        ...acc,
        [`Kho ${warehouse.name}`]: '-',
      }), {}),
    };

    const branchImportStructure = {
      [`${ImportTypeNames.RETURNED_ORDER}`]: orderedBranches.reduce((acc, branch) => ({
        ...acc,
        [`Chi nhánh ${branch.name}`]: '-',
      }), {}),
    };

    const branchExportStructure = {
      [`${ExportTypeNames.SALES_ORDER}`]: orderedBranches.reduce((acc, branch) => ({
        ...acc,
        [`Chi nhánh ${branch.name}`]: '-',
      }), {}),
    };

    return response.map((item, index) => {
      const importData = Array.from(allImportKeys).reduce((acc, key) => ({ ...acc, [key]: '-' }), {});
      const exportData = Array.from(allExportKeys).reduce((acc, key) => ({ ...acc, [key]: '-' }), {});

      const warehouseImports = JSON.parse(JSON.stringify(warehouseImportStructure));
      const warehouseExports = JSON.parse(JSON.stringify(warehouseExportStructure));
      const branchImports = JSON.parse(JSON.stringify(branchImportStructure));
      const branchExports = JSON.parse(JSON.stringify(branchExportStructure));

      item.transfers.forEach((transfer) => {
        if (transfer.targetWarehouseName) {
          if (transfer.action === 'IMPORT') {
            warehouseImports[`Nhập ${ImportTypeNames.WAREHOUSE_TRANSFER}`][`Kho ${transfer.targetWarehouseName}`] = transfer.quantity || '-';
          } else if (transfer.action === 'EXPORT') {
            warehouseExports[`Xuất ${ExportTypeNames.WAREHOUSE_TRANSFER}`][`Kho ${transfer.targetWarehouseName}`] = transfer.quantity || '-';
          }
        } else if (transfer.branchName) {
          if (transfer.action === 'IMPORT') {
            branchImports[`${ImportTypeNames.RETURNED_ORDER}`][`Chi nhánh ${transfer.branchName}`] = transfer.quantity || '-';
          } else if (transfer.action === 'EXPORT') {
            branchExports[`${ExportTypeNames.SALES_ORDER}`][`Chi nhánh ${transfer.branchName}`] = transfer.quantity || '-';
          }
        } else {
          const key = transfer.typeName;
          if (transfer.action === 'IMPORT') {
            importData[key] = transfer.quantity || '-';
          } else if (transfer.action === 'EXPORT') {
            exportData[key] = transfer.quantity || '-';
          }
        }
      });

      return {
        STT: offset + index + 1,
        SKU: item.productSku || '',
        'Mã nhà cung cấp': item.supplierId.join(', ') || '',
        'Tên thương hiệu': item.brandName || '',
        'Sản phẩm': item.productName || '',
        'Tồn đầu': item.beginningQuantity || 0,
        ...branchImports,
        ...importData,
        ...warehouseImports,
        'Tổng nhập': item.totalQuantityImport || 0,
        ...branchExports,
        ...exportData,
        ...warehouseExports,
        'Tổng xuất': item.totalQuantityExport || 0,
        'Tồn cuối': item.endingQuantity || 0,
      };
    });
  }

  async reportSummaryWarehouseInventory(platformId: number, filter: FilterSummaryWarehouseInventoryDto, offset: number, limit: number) {
    const data = await this.reportsRepository.reportSummaryWarehouseInventory(platformId, filter, offset, limit);

    const daysInMonth = moment().month(filter.month - 1).year(filter.year).daysInMonth();

    const defaultDates = Array.from({ length: daysInMonth }, (_, i) => i + 1)
      .reduce((acc, day) => ({ ...acc, [day]: '-' }), {});

    return data.map((item, index) => {
      const sortedImportDate = Object.entries({
        ...defaultDates,
        ...item.importDate,
      })
        .sort(([a], [b]) => Number(a) - Number(b))
        .reduce((acc, [key, value]) => ({
          ...acc,
          [key]: value === 0 ? '-' : value,
        }), {});

      const sortedExportDate = Object.entries({
        ...defaultDates,
        ...item.exportDate,
      })
        .sort(([a], [b]) => Number(a) - Number(b))
        .reduce((acc, [key, value]) => ({
          ...acc,
          [key]: value === 0 ? '-' : value,
        }), {});

      const mappedItem = {
        index: offset + index + 1,
        productSku: item.productSku,
        productName: item.productName,
        supplierId: item.supplierId.join(', '),
        brandName: item.brandName,
        beginningQuantity: item.beginningQuantity,
        importDate: sortedImportDate,
        totalQuantityImport: item.totalQuantityImport,
        exportDate: sortedExportDate,
        totalQuantityExport: item.totalQuantityExport,
        endingQuantity: item.endingQuantity,
      };

      return mapKeys(mappedItem, EXPORT_SUMMARY_WAREHOUSE_INVENTORY_MAPPING);
    });
  }

  async viewReportCustomerLateArrival(platformId: number, filter: FilterCustomerLateArrivalParams, page: number, pageSize: number) {
    const data = await this.reportsRepository.reportCustomerLateArrival(platformId, filter, (page - 1) * pageSize, pageSize);
    const count = await this.reportsRepository.countCustomerLateArrival(platformId, filter);

    const formattedData = (data as any[])
      .map((item) => ({
        customerId: item.customer_id,
        customerName: item.customer_name,
        visitId: item.visit_id,
        branchId: item.branch_id,
        branchName: item.branch_name,
        appointmentDate: item.appointment_date,
        daysOverdue: Number(item.days_overdue),
        hasDoctor: item.has_doctor,
        stageName: item.stage_name,
        progressName: item.progress_name,
        lastCallCaller: item.last_call_caller,
        lastCallNote: item.last_call_note,
        lastCallDate: item.last_call_date,
        lastCallResult: item.last_call_result,
        lastCallResultId: item.last_call_result_id,
        lastComplaintIssue: item.last_complaint_issue,
        lastComplaintDate: item.last_complaint_date,
        lastComplaintSolution: item.last_complaint_solution,
        lastComplaintTopics: item.last_complaint_topics,
        lastComplaintTitle: item.last_complaint_title,
        reasonId: item.reason_id,
        reasonName: item.reason_name,
        basisId: item.basis_id,
        basisName: item.basis_name,
        totalAmount: Number(item.total_amount),
        staffId: item.staff_id,
        staffName: item.staff_name,
        visitCount: item.visit_count,
      }));

    return makePaginationResponse(formattedData, page, pageSize, Number(count));
  }

  async reportCustomerLateArrivalByCustomerId(platformId: number, customerId: number) {
    const data = await this.reportsRepository.reportCustomerLateArrivalByCustomerId(platformId, customerId);

    const formattedData = (data as any[])
      .map((item) => ({
        customerId: item.customer_id,
        customerName: item.customer_name,
        customerAvatarUrl: item.customer_avatar_url,
        visitId: item.visit_id,
        branchId: item.branch_id,
        branchName: item.branch_name,
        appointmentDate: item.appointment_date,
        daysOverdue: Number(item.days_overdue),
        hasDoctor: item.has_doctor,
        stageName: item.stage_name,
        progressName: item.progress_name,
        lastCallCaller: item.last_call_caller,
        lastCallNote: item.last_call_note,
        lastCallDate: item.last_call_date,
        lastCallResult: item.last_call_result,
        lastCallResultId: item.last_call_result_id,
        lastComplaintIssue: item.last_complaint_issue,
        lastComplaintDate: item.last_complaint_date,
        lastComplaintSolution: item.last_complaint_solution,
        lastComplaintTopics: item.last_complaint_topics,
        lastComplaintTitle: item.last_complaint_title,
        reasonId: item.reason_id,
        reasonName: item.reason_name,
        basisId: item.basis_id,
        basisName: item.basis_name,
        totalAmount: Number(item.total_amount),
        staffId: item.staff_id,
        staffName: item.staff_name,
        visitCount: item.visit_count,
      }));

    return formattedData?.[0] ?? null;
  }

  async exportReportCustomerLateArrival(platformId: number, filter: FilterCustomerLateArrivalParams, offset: number, limit: number) {
    const data = await this.reportsRepository.reportCustomerLateArrival(platformId, filter, offset, limit);

    const formattedData = (data as any[])
      .map((item, index) => ({
        index: offset + index + 1,
        branch: item.branch_name || '-',
        customerId: item.customer_id || '-',
        customerName: item.customer_name || '-',
        appointmentDate: moment(item.appointment_date).tz(TIMEZONE_VN).format('DD/MM/YYYY'),
        daysOverdue: item.days_overdue || '-',
        group: item.has_doctor ? 'Có khám' : 'Không khám',
        stage: item.stage_name || '-',
        progress: Array.isArray(item.progress_name) ? item.progress_name : '-',
        doctor: item.staff_name || '-',
        visitCount: item.visit_count || '-',
        totalAmount: item.total_amount || '-',
        reason: item.reason_name || '-',
        basis: item.basis_name || '-',
        lastCallDate: item.last_call_date ? moment(item.last_call_date).tz(TIMEZONE_VN).format('DD/MM/YYYY') : '-',
        lastCallNote: item.last_call_note || '-',
        lastCallResult: item.last_call_result || '-',
        lastCallCaller: item.last_call_caller || '-',
        lastComplaintTitle: item.last_complaint_title || '-',
        lastComplaintTopics: (item.last_complaint_topics as any[]).map((topic) => topic.name).join(', ') || '-',
        lastComplaintIssue: item.last_complaint_issue || '-',
        lastComplaintSolution: item.last_complaint_solution || '-',
        lastComplaintDate: item.last_complaint_date ? moment(item.last_complaint_date).tz(TIMEZONE_VN).format('DD/MM/YYYY') : '-',
      }));

    return formattedData.map((item) => mapKeys(item, EXPORT_CUSTOMER_LATE_ARRIVAL_MAPPING));
  }

  async getAttritionReasons(platformId: number) {
    return this.reportsRepository.getAttritionReasons(platformId);
  }

  async getAttritionBases(platformId: number) {
    return this.reportsRepository.getAttritionBases(platformId);
  }

  async updateAttritionReason(platformId: number, customerId: number, data: UpdateCustomerAttritionReasonDto) {
    if (data.reasonId) {
      const attritionReason = await this.reportsRepository.getAttritionReason(platformId, data.reasonId);

      if (!attritionReason) {
        throw new BaseException(Errors.REPORT.REPORT_SERVICE_ATTRITION_REASON_NOT_FOUND);
      }
    }

    const customerAttritionReason = await this.reportsRepository.getCustomerAttritionReason(platformId, customerId);

    if (!customerAttritionReason) {
      const createData = {
        platformId,
        customerId,
        reasonId: data.reasonId,
      };
      return this.reportsRepository.createAttritionReason(createData);
    }

    const updateData = data.reasonId !== customerAttritionReason.reasonId ? {
      reasonId: data.reasonId,
      isActive: true,
    } : {
      isActive: false,
    };

    return this.reportsRepository.updateAttritionReason(customerAttritionReason.id, updateData);
  }

  async updateAttritionBasis(platformId: number, customerId: number, data: UpdateCustomerAttritionBasisDto) {
    if (data.basisId) {
      const attritionBase = await this.reportsRepository.getAttritionBase(platformId, data.basisId);

      if (!attritionBase) {
        throw new BaseException(Errors.REPORT.REPORT_SERVICE_ATTRITION_BASE_NOT_FOUND);
      }
    }

    const customerAttritionBasis = await this.reportsRepository.getCustomerAttritionBasis(platformId, customerId);

    if (!customerAttritionBasis) {
      const createData = {
        platformId,
        customerId,
        basisId: data.basisId,
      };
      return this.reportsRepository.createAttritionBasis(createData);
    }

    const updateData = data.basisId !== customerAttritionBasis.basisId ? {
      basisId: data.basisId,
      isActive: true,
    } : {
      isActive: false,
    };

    return this.reportsRepository.updateAttritionBasis(customerAttritionBasis.id, updateData);
  }

  private splitDatesByNow(dates: Date[]) {
    const now = moment().tz(this.timezone).startOf('day');
    const pastDates: Date[] = [];
    const futureDates: Date[] = [];

    dates.forEach((date) => {
      const current = moment(date).tz(this.timezone).startOf('day');

      if (current.isBefore(now, 'day')) {
        pastDates.push(date);
      } else {
        futureDates.push(date);
      }
    });

    return {
      pastDates,
      futureDates,
    };
  }

  async reportCapacity(platformId: number, filter: FilterReportCapacityDto) {
    const capacityOptions = await this.capacityHistoryOptionsRepository.findActive(platformId);
    const historyDates = capacityOptions.map((option) => moment(filter.date).tz(this.timezone).subtract(option.timeFrameDay, 'days').toDate());

    const [capacityData, historyData, bookedData] = await Promise.all([
      this.reportsRepository.getClinicCapacityByDate(
        platformId,
        filter.branchId,
        filter.titleId,
        filter.date,
      ),
      this.reportsRepository.getClinicCapacityHistoryByDates(
        platformId,
        filter.branchId,
        filter.titleId,
        historyDates.length > 0 ? historyDates : [filter.date],
      ),
      this.reportsRepository.getClinicBookedAppointmentsByDate(
        platformId,
        filter.branchId,
        filter.titleId,
        filter.date,
      ),
    ]);

    const hourBlocks = new Set([
      ...capacityData.map((item) => item.hourBlock),
      ...historyData.map((item) => item.hourBlock),
      ...bookedData.map((item) => item.hourBlock),
    ]);

    const merged = Array.from(hourBlocks)
      .sort((a, b) => a - b)
      .map((hourBlock) => ({
        hourBlock,
        capacity: capacityData.find((item) => item.hourBlock === hourBlock)?.capacity ?? 0,
        history: historyData.find((item) => item.hourBlock === hourBlock)?.history ?? 0,
        booked: bookedData.find((item) => item.hourBlock === hourBlock)?.booked ?? 0,
      }));

    return merged;
  }

  async reportCapacityClinic(platformId: number, filter: FilterReportCapacityClinicDto) {
    // Step 1: Get history dates from capacity options
    const capacityOptions = await this.capacityHistoryOptionsRepository.findActive(platformId);
    const historyDates = capacityOptions.length
      ? capacityOptions.map((option) => moment(filter.date).tz(this.timezone).subtract(option.timeFrameDay, 'days').toDate())
      : [filter.date];

    // Step 2: Get all required data in parallel
    const [
      capacityByProduct,
      visitsByHour,
      scheduledByHour,
      productServicePercentages,
      remainingCapacityByTitle,
    ] = await Promise.all([
      this.reportsRepository.getMaxRemainingCapacityByProductService(platformId, filter.branchId, filter.date),
      this.reportsRepository.getClinicVisitsByAppointmentByDate(platformId, filter.branchId, filter.date),
      this.reportsRepository.getClinicScheduledAppointmentsByDate(platformId, filter.branchId, filter.date),
      this.reportsRepository.getProductServicePercentagesByHourBlock(platformId, filter.branchId, historyDates),
      this.reportsRepository.getRemainingCapacityByTitleAndHourBlock(platformId, filter.branchId, filter.date),
    ]);

    // Step 3: Build percentage map: hourBlock -> productServiceId -> percentage
    const percentageMap = productServicePercentages.reduce((acc, item) => {
      if (!acc.has(item.hourBlock)) {
        acc.set(item.hourBlock, new Map());
      }
      acc.get(item.hourBlock)!.set(item.productServiceId, item.percentage);
      return acc;
    }, new Map<number, Map<number, number>>());

    // Step 4: Build remaining capacity map: hourBlock -> titleId -> remainingCapacity
    const remainingMap = remainingCapacityByTitle.reduce((acc, item) => {
      if (!acc.has(item.hourBlock)) {
        acc.set(item.hourBlock, []);
      }
      acc.get(item.hourBlock)!.push({
        titleId: item.titleId,
        remainingCapacity: item.remainingCapacity,
      });
      return acc;
    }, new Map<number, Array<{ titleId: number; remainingCapacity: number }>>());

    // Step 5: Collect all productServiceIds
    const allProductServiceIds = new Set([
      ...productServicePercentages.map((item) => item.productServiceId),
      ...capacityByProduct.map((item) => item.productServiceId),
    ]);

    // Step 6: Get quantities for all productService + title combinations
    const quantities = await this.reportsRepository.getQuantityByTitleAndProductService(
      platformId,
      filter.branchId,
      Array.from(allProductServiceIds),
    );

    // Step 7: Build quantity map: `${titleId}-${productServiceId}` -> quantity
    const quantityMap = quantities.reduce((acc, item) => {
      acc.set(`${item.titleId}-${item.productServiceId}`, item.quantity);
      return acc;
    }, new Map<string, number>());

    // Step 8: Collect all hour blocks
    const allHourBlocks = new Set([
      ...capacityByProduct.map((item) => item.hourBlock),
      ...visitsByHour.map((item) => item.hourBlock),
      ...scheduledByHour.map((item) => item.hourBlock),
      ...productServicePercentages.map((item) => item.hourBlock),
      ...remainingCapacityByTitle.map((item) => item.hourBlock),
    ]);

    // Step 9: Group product services by hour block
    const productServicesByHour = capacityByProduct.reduce((acc, item) => {
      if (!acc.has(item.hourBlock)) {
        acc.set(item.hourBlock, []);
      }
      acc.get(item.hourBlock)!.push({
        productServiceId: item.productServiceId,
        remainingCapacity: item.remainingCapacity,
      });
      return acc;
    }, new Map<number, Array<{ productServiceId: number; remainingCapacity: number }>>());

    // Step 10: Calculate Tmax for each hourBlock using Cách 1
    return Array.from(allHourBlocks)
      .sort((a, b) => a - b)
      .map((hourBlock) => {
        const visits = visitsByHour.find((item) => item.hourBlock === hourBlock);
        const scheduled = scheduledByHour.find((item) => item.hourBlock === hourBlock);
        const productServices = productServicesByHour.get(hourBlock) || [];
        const percentages = percentageMap.get(hourBlock) || new Map();
        const titles = remainingMap.get(hourBlock) || [];

        const tMax = this.calculateTMaxForHourBlock(
          titles,
          productServices,
          percentages,
          quantityMap,
        );

        return {
          hourBlock,
          capacity: tMax,
          booked: visits?.booked ?? 0,
          notBooked: visits?.notBooked ?? 0,
          scheduled: scheduled?.scheduled ?? 0,
          productServices: productServices.sort((a, b) => a.productServiceId - b.productServiceId),
        };
      });
  }

  /**
   * Compute Tmax for a single hourBlock based on:
   * - remainingCapacity[title]: remaining capacity per title (doctor, nurse, ...)
   * - quantity[title][ps]: capacity units consumed on a title by one visit of productService ps
   * - percentage[ps]: visit ratio of each productService in the hourBlock,
   *   computed from history as: count(ps) / totalVisits (aggregated over historyDates)
   *
   * For each title, assuming we want to add a total of T new visits in that hourBlock:
   *   denominator(title) = SUM_over_ps( quantity[title][ps] * percentage[ps] )
   *   T_title            = remainingCapacity[title] / denominator(title)
   *
   * Tmax(hourBlock) = MIN_over_title( T_title ).
   */
  private calculateTMaxForHourBlock(
    titles: Array<{ titleId: number; remainingCapacity: number }>,
    productServices: Array<{ productServiceId: number; remainingCapacity: number }>,
    percentages: Map<number, number>,
    quantityMap: Map<string, number>,
  ): number {
    if (!titles.length || !productServices.length || !percentages.size) {
      return 0;
    }

    const tMaxValues = titles
      .map(({ titleId, remainingCapacity }) => {
        // denominator = SUM(quantity[title][ps] * percentage[ps]) cho tất cả productService
        const denominator = productServices.reduce((sum, ps) => {
          const percentage = percentages.get(ps.productServiceId) ?? 0;
          const quantity = quantityMap.get(`${titleId}-${ps.productServiceId}`) ?? 0;

          if (quantity > 0 && percentage > 0) {
            return sum + (quantity * percentage);
          }

          return sum;
        }, 0);

        if (denominator > 0) {
          return remainingCapacity / denominator;
        }

        return Infinity;
      })
      .filter((value) => Number.isFinite(value));

    if (!tMaxValues.length) {
      return 0;
    }

    return Math.floor(Math.min(...tMaxValues));
  }
}
