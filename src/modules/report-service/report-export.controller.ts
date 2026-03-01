import { COMMON_CONSTANT, PAYMENT_METHODS, Permission } from '@n-constants';
import {
  CUSTOMER_PER_STAFF_MAPPING as CUSTOMER_STAFF_ASSIGNMENT_MAPPING, MISA, ORDER_BY_BRANCH_FOR_ASSIGNED_STAFF_MAPPING, RETURN_ORDER_MAPPING, REVENUE_BY_PAYMENT_MAPPING, SELLING_ORDER_MAPPING,
} from '@n-constants/mapping.constant';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { SseHeader } from '@n-decorators/sse-decorator';
import { GetUserDto } from '@n-dtos';
import { FilterReportFirstOrderCommissionsDto } from '@n-modules/report-service/dto/filter-first-order-commissions.dto';
import { FilterClinicDto } from '@n-modules/report-service/dto/filter-report-clinic.dto';
import {
  FilterStaffCommissionByOrderDto,
} from '@n-modules/report-service/dto/filter-report-staff-commission-by-order.dto';
import { StreamingService } from '@n-modules/shared-service/streaming/streaming.service';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import {
  Controller, Get,
  Inject, Injectable,
  Query, Res,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  AuthServiceUser, CategoryType, CateServiceCategory, OrderType,
} from '@prisma/client';
import { Response } from 'express';

import { Cache } from 'cache-manager';
import moment from 'moment-timezone';
import { from } from 'rxjs';
import { CustomerReportsService } from './customer-reports.service';
import { FilterUsedVIPServiceCustomerDto } from './dto/filter-customers-used-vip-service.dto';
import { FilterGeneralPharmacistDto } from './dto/filter-general-pharmacist.dto';
import { FilterNewCustomersDto } from './dto/filter-new-customers.dto';
import { FilterNewReferCustomersDto } from './dto/filter-new-refer-customers.dto';
import { FilterReportAppointmentsDto } from './dto/filter-report-appointments.dto';
import { FilterCheckupDto } from './dto/filter-report-checkup.dto';
import { FilterReportServiceCommissionRevenueConsultantDto } from './dto/filter-report-commission-revenue-consultant';
import { FilterReportCustomerByChannelDto, FilterReportCustomerByChannelParams } from './dto/filter-report-customer-by-channel.dto';
// import { FilterReportCustomerPerStaffDto } from './dto/filter-report-customer-by-staff.dto';
import { FilterCustomerLateArrivalDto } from './dto/filter-customer-late-arrival.dto';
import { FilterNewLeadsDto } from './dto/filter-new-leads.dto';
import { FilterReportArrivalDto } from './dto/filter-report-arrival.dto';
import { FilterReportKioskStocksDto } from './dto/filter-report-kiosk-stocks.dto';
import { FilterReportKioskDto } from './dto/filter-report-kiosk.dto';
import { FilterReportOrdersByBranchForAssignedStaffDto } from './dto/filter-report-orders-by-branch-for-assigned-staff';
import { FilterReportPrescriptionDto } from './dto/filter-report-prescription.dto';
import { FilterReportProductRepurchaseReminderDto } from './dto/filter-report-product-repurchase-reminder.dto';
import { FilterReportRevenueByOrderBothTypesDto } from './dto/filter-report-revenue-order-both-types.dto';
import { FilterReportRevenueByOrderDto } from './dto/filter-report-revenue-order.dto';
import { FilterReportRevenueByPaymentDto } from './dto/filter-report-revenue-payment.dto';
import { FilterReportRevenueByProductDto } from './dto/filter-report-revenue-product.dto';
import { FilterReportServedStaffDto } from './dto/filter-report-served-staff.dto';
import { FilterCustomerByStaffAssignmentsDto } from './dto/filter-report-service-customer-staff-assignments';
import { FilterFindStatsNewReferredCustomersDto } from './dto/filter-stats-new-referred-customers.dto';
import { FilterSummaryWarehouseInventoryDto } from './dto/filter-summary-warehouse-inventory.dto';
import { FilterVipPurchaseGroupDto } from './dto/filter-vip-purchase-group.dto';
import { FilterExportTransactionDto } from './dto/filter-warehouse-export-transactions.dto';
import { FilterImportTransactionDto } from './dto/filter-warehouse-import-transaction.dto';
import { FilterWarehouseInventoryDto } from './dto/filter-warehouse-inventory.dto';
import { ReportJob } from './jobs/report.job';
import { ReportMonitor } from './jobs/report.monitor';
import { ReportsService } from './reports.service';

@Controller('report/export')
@ApiTags('Report')
@Injectable()
export class ReportExportController {
  constructor(
    private readonly reportsService: ReportsService,
    private readonly customerReportsService: CustomerReportsService,
    private readonly streamingService: StreamingService,
    private readonly reportJob: ReportJob,
    private readonly reportMonitor: ReportMonitor,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) { }

  private getCacheKey(reportName: string) {
    return `${reportName}_lastUpdateTime`;
  }

  @Get('revenue-order')
  @SseHeader()
  @Permissions([Permission.EXPORT_REVENUE_ORDER_REPORT])
  @AuthClaims()
  async getReportByOrder(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterReportRevenueByOrderDto,
    @Res() res: Response,
  ) {
    const lastUpdateTime = await this.cacheManager.get<number>(this.getCacheKey('reportRevenueByOrder'));
    if (!lastUpdateTime &&
      (Date.now() >= new Date(filter.from).getTime() && Date.now() <= new Date(filter.to).getTime())
    ) {
      const startDay = moment.tz(TIMEZONE_VN).clone().startOf('day').toDate();
      const endDay = moment.tz(TIMEZONE_VN).clone().endOf('day').toDate();
      await this.reportMonitor.observeJob({
        callback: () => this.reportJob.reportRevenueByOrder(startDay, endDay),
        queryParams: {
          startDay,
          endDay,
        },
      });
      await this.cacheManager.set(this.getCacheKey('reportRevenueByOrder'), Date.now(), { ttl: 60 });
    }

    const paymentMethods = (await this.reportsService.getCategories(user.platformId, { type: CategoryType.payment_method }));

    const paymentMethodMapping = paymentMethods.sort((a, b) => {
      if (a.name === PAYMENT_METHODS.LOYALTY_POINT) return -1;
      if (b.name === PAYMENT_METHODS.LOYALTY_POINT) return 1;
      if (a.name === PAYMENT_METHODS.CASH) return -1;
      if (b.name === PAYMENT_METHODS.CASH) return 1;
      return a.id - b.id;
    }).reduce((acc, currMethod) => ({
      ...acc,
      [`P${currMethod.id}`]: currMethod.name,
    }), {});

    const MAPPING: Record<string, string> = {
      ...(filter.orderType === OrderType.SOR ? RETURN_ORDER_MAPPING : SELLING_ORDER_MAPPING),
      ...paymentMethodMapping,
    };

    if (!filter.branchIds?.length) {
      filter.branchIds = user.branchIds;
    }

    const branches = filter.branchIds?.length ? await this.reportsService.getCategories(
      user.platformId,
      {
        type: CategoryType.branch,
        ids: filter.branchIds,
      },
    ) : [];

    const warehouses = filter.warehouseIds?.length ? await this.reportsService.getCategories(
      user.platformId,
      {
        type: CategoryType.warehouse,
        ids: filter.warehouseIds,
      },
    ) : [];

    const createFetchFunc = (offset: number) => from(this.reportsService.reportRevenueByOrder(user.platformId, {
      orderType: filter.orderType,
      statuses: filter.statuses,
      branchNames: branches?.map((b) => b.name),
      warehouseNames: warehouses?.map((b) => b.name),
      from: filter.from,
      to: filter.to,
      paymentMethodMapping,
    }, COMMON_CONSTANT.DEFAULT_STREAMING_LIMIT, offset, MAPPING));

    return this.streamingService.streamDataWithLimit(createFetchFunc, res, COMMON_CONSTANT.DEFAULT_STREAMING_LIMIT);
  }

  @Get('revenue-order-both-types')
  @SseHeader()
  @Permissions([Permission.EXPORT_REVENUE_ORDER_BOTH_TYPES_REPORT])
  @AuthClaims()
  async getReportByOrderBothTypes(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterReportRevenueByOrderBothTypesDto,
    @Res() res: Response,
  ) {
    const lastUpdateTime = await this.cacheManager.get<number>(this.getCacheKey('reportRevenueByOrder'));
    if (!lastUpdateTime &&
      (Date.now() >= new Date(filter.from).getTime() && Date.now() <= new Date(filter.to).getTime())
    ) {
      const startDay = moment.tz(TIMEZONE_VN).clone().startOf('day').toDate();
      const endDay = moment.tz(TIMEZONE_VN).clone().endOf('day').toDate();
      await this.reportMonitor.observeJob({
        callback: () => this.reportJob.reportRevenueByOrder(startDay, endDay),
        queryParams: {
          startDay,
          endDay,
        },
      });
      await this.cacheManager.set(this.getCacheKey('reportRevenueByOrder'), Date.now(), { ttl: 60 });
    }

    const paymentMethods = (await this.reportsService.getCategories(user.platformId, { type: CategoryType.payment_method }));

    const paymentMethodMapping = paymentMethods.sort((a, b) => {
      if (a.name === PAYMENT_METHODS.LOYALTY_POINT) return -1;
      if (b.name === PAYMENT_METHODS.LOYALTY_POINT) return 1;
      if (a.name === PAYMENT_METHODS.CASH) return -1;
      if (b.name === PAYMENT_METHODS.CASH) return 1;
      return a.id - b.id;
    }).reduce((acc, currMethod) => ({
      ...acc,
      [`P${currMethod.id}`]: currMethod.name,
    }), {});

    const MAPPING: Record<string, string> = {
      ...SELLING_ORDER_MAPPING,
      ...paymentMethodMapping,
    };

    if (!filter.branchIds?.length) {
      filter.branchIds = user.branchIds;
    }

    const branches = filter.branchIds?.length ? await this.reportsService.getCategories(
      user.platformId,
      {
        type: CategoryType.branch,
        ids: filter.branchIds,
      },
    ) : [];

    const warehouses = filter.warehouseIds?.length ? await this.reportsService.getCategories(
      user.platformId,
      {
        type: CategoryType.warehouse,
        ids: filter.warehouseIds,
      },
    ) : [];

    const createFetchFunc = (offset: number) => from(this.reportsService.reportRevenueByOrderBothTypes(user.platformId, {
      statuses: filter.statuses,
      branchNames: branches?.map((b) => b.name),
      warehouseNames: warehouses?.map((b) => b.name),
      from: filter.from,
      to: filter.to,
      paymentMethodMapping,
    }, COMMON_CONSTANT.DEFAULT_STREAMING_LIMIT, offset, MAPPING));

    return this.streamingService.streamFilteredDataWithLimit(createFetchFunc, res, COMMON_CONSTANT.DEFAULT_STREAMING_LIMIT);
  }

  @Get('revenue-payment')
  @SseHeader()
  @Permissions([Permission.EXPORT_REVENUE_PAYMENT_REPORT])
  @AuthClaims()
  async getReportByPayment(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterReportRevenueByPaymentDto,
    @Res() res: Response,
  ) {
    if ((Date.now() >= new Date(filter.from).getTime() && Date.now() <= new Date(filter.to).getTime())
    ) {
      const startDay = moment.tz(TIMEZONE_VN).clone().startOf('day').toDate();
      const endDay = moment.tz(TIMEZONE_VN).clone().endOf('day').toDate();
      const date = moment.tz(TIMEZONE_VN).clone().startOf('day').format('YYYY-MM-DD');
      await this.reportMonitor.observeJob({
        callback: () => this.reportJob.generateRevenueReportByPayment(startDay, endDay, date),
        queryParams: {
          startDay,
          endDay,
          date,
        },
      });
    }

    if (!filter.branchIds?.length) {
      filter.branchIds = user.branchIds;
    }

    const paymentMethods = await this.reportsService.getCategories(user.platformId, { type: CategoryType.payment_method });

    const sortedPaymentMethods = paymentMethods.filter((one) => one.name !== PAYMENT_METHODS.LOYALTY_POINT && one.name !== PAYMENT_METHODS.CASH).sort((a, b) => a.id - b.id);

    const cashMethod = paymentMethods.find((one) => one.name === PAYMENT_METHODS.CASH);

    const loyaltyMethod = paymentMethods.find((one) => one.name === PAYMENT_METHODS.LOYALTY_POINT);

    const finalPaymentMethods = [loyaltyMethod, cashMethod, ...sortedPaymentMethods];

    const paymentMethodMapping = finalPaymentMethods.reduce((acc, currMethod) => ({
      ...acc,
      [`P${currMethod.id}`]: currMethod.name,
    }), {});

    const MAPPING = {
      paymentDate: REVENUE_BY_PAYMENT_MAPPING.paymentDate,
      ...paymentMethodMapping,
      totalAmount: REVENUE_BY_PAYMENT_MAPPING.totalAmount,
    };

    const createFetchFunc = (offset: number) => from(this.reportsService.reportRevenueByPayment(user.platformId, COMMON_CONSTANT.REPORT_PAYMENT_LIMIT, offset, filter, MAPPING));

    return this.streamingService.streamDataWithLimit(createFetchFunc, res, COMMON_CONSTANT.REPORT_PAYMENT_LIMIT);
  }

  @Get('revenue-product')
  @SseHeader()
  @Permissions([Permission.EXPORT_REVENUE_PRODUCT_REPORT])
  @AuthClaims()
  async reportRevenueByProduct(
    @Res() res: Response,
    @GetUser() user: GetUserDto,
    @Query() filter: FilterReportRevenueByProductDto,
  ) {
    const lastUpdateTime = await this.cacheManager.get<number>(this.getCacheKey('generateDailyRevenueReportByProduct'));
    if (!lastUpdateTime &&
      (Date.now() >= new Date(filter.from).getTime() && Date.now() <= new Date(filter.to).getTime())
    ) {
      const startDay = moment.tz(TIMEZONE_VN).clone().startOf('day').toDate();
      const endDay = moment.tz(TIMEZONE_VN).clone().endOf('day').toDate();
      const date = moment.tz(TIMEZONE_VN).clone().startOf('day').format('YYYY-MM-DD');
      await this.reportMonitor.observeJob({
        callback: () => this.reportJob.generateDailyRevenueReportByProduct(startDay, endDay, date),
        queryParams: {
          startDay,
          endDay,
          date,
        },
      });
      await this.cacheManager.set(this.getCacheKey('generateDailyRevenueReportByProduct'), Date.now(), { ttl: 60 });
    }

    if (!filter?.branchIds?.length) {
      filter.branchIds = user.branchIds;
    }

    const createFetchFunc = (offset: number) => from(this.reportsService.reportRevenueByProduct(user.platformId, COMMON_CONSTANT.DEFAULT_STREAMING_LIMIT, offset, filter));
    return this.streamingService.streamDataWithLimit(createFetchFunc, res, COMMON_CONSTANT.DEFAULT_STREAMING_LIMIT);
  }

  @Get('appointments')
  @SseHeader()
  @Permissions([Permission.EXPORT_APPOINTMENT_REPORT])
  @AuthClaims()
  async getReport(
    @Res() res: Response,
    @GetUser() user: GetUserDto,
    @Query() filter: FilterReportAppointmentsDto,
  ) {
    const branchIds = filter.branchIds?.length ? filter.branchIds : user.branchIds;

    const branches = await this.reportsService.getCategories(user.platformId, { type: CategoryType.branch, ids: branchIds });

    const createFetchFunc = (branch: CateServiceCategory) => from(this.reportsService.reportAppointments(user.platformId, branch, filter));

    return this.streamingService.streamDataWithRange(createFetchFunc, res, branches);
  }

  @Get('arrival')
  @SseHeader()
  @Permissions([Permission.GET_VISITS])
  @AuthClaims()
  async reportArrivalTime(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterReportArrivalDto,
    @Res() res: Response,
  ) {
    const fromDate = filter.from ? filter.from : (await this.reportsService.getEarliestArrivalTime(user.platformId)).date;
    const toDate = filter.to ? filter.to : (await this.reportsService.getLatestArrivalTime(user.platformId)).date;

    const dateRange = this.reportsService.getDateRange(fromDate, toDate);

    dateRange.push('total');

    if (!filter.branchIds?.length) {
      filter.branchIds = user.branchIds;
    }

    const createFetchFunc = (date: string) => from(this.reportsService.reportArrivalTime(user.platformId, filter, date, fromDate, toDate));

    return this.streamingService.streamDataWithRange(createFetchFunc, res, dateRange);
  }

  @Get('new-customers')
  @SseHeader()
  @Permissions([Permission.EXPORT_NEW_CUSTOMER_REPORT])
  @AuthClaims()
  async getNewCustomers(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterNewCustomersDto,
    @Res() res: Response,
  ) {
    const lastUpdateTime = await this.cacheManager.get<number>(this.getCacheKey('reportNewCustomers'));
    if (!lastUpdateTime &&
      (Date.now() >= new Date(filter.from).getTime() && Date.now() <= new Date(filter.to).getTime())
    ) {
      const startDay = moment.tz(TIMEZONE_VN).clone().startOf('day').toDate();
      const endDay = moment.tz(TIMEZONE_VN).clone().endOf('day').toDate();
      await this.reportMonitor.observeJob({
        callback: () => this.reportJob.reportNewCustomers(startDay, endDay),
        queryParams: {
          startDay,
          endDay,
        },
      });
      await this.cacheManager.set(this.getCacheKey('reportNewCustomers'), Date.now(), { ttl: 60 });
    }

    const createFetchFunc = (offset: number) => from(this.customerReportsService.getListNewCustomers(user.platformId, filter, COMMON_CONSTANT.NEW_CUSTOMER_LIMIT, offset));

    return this.streamingService.streamDataWithLimit(createFetchFunc, res, COMMON_CONSTANT.NEW_CUSTOMER_LIMIT);
  }

  @Get('new-leads')
  @SseHeader()
  @Permissions([Permission.EXPORT_NEW_LEAD_REPORT])
  @AuthClaims()
  async getNewLeads(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterNewLeadsDto,
    @Res() res: Response,
  ) {
    const lastUpdateTime = await this.cacheManager.get<number>(this.getCacheKey('reportNewLeads'));
    if (!lastUpdateTime &&
      (Date.now() >= new Date(filter.from).getTime() && Date.now() <= new Date(filter.to).getTime())
    ) {
      const startDay = moment.tz(TIMEZONE_VN).clone().startOf('day').toDate();
      const endDay = moment.tz(TIMEZONE_VN).clone().endOf('day').toDate();
      await this.reportMonitor.observeJob({
        callback: () => this.reportJob.reportNewLeads(startDay, endDay),
        queryParams: {
          startDay,
          endDay,
        },
      });
      await this.cacheManager.set(this.getCacheKey('reportNewLeads'), Date.now(), { ttl: 60 });
    }

    const createFetchFunc = (offset: number) => from(this.customerReportsService.getListNewLeads(user.platformId, filter, COMMON_CONSTANT.NEW_CUSTOMER_LIMIT, offset));

    return this.streamingService.streamDataWithLimit(createFetchFunc, res, COMMON_CONSTANT.NEW_CUSTOMER_LIMIT);
  }

  @Get('new-refer-customers')
  @SseHeader()
  @Permissions([Permission.EXPORT_NEW_REFER_CUSTOMER_REPORT])
  @AuthClaims()
  async getNewReferCustomers(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterNewReferCustomersDto,
    @Res() res: Response,
  ) {
    if (!filter.branchIds?.length) {
      filter.branchIds = user.branchIds;
    }

    const createFetchFunc = (offset: number) => from(this.customerReportsService.getListNewReferCustomers(user.platformId, filter, COMMON_CONSTANT.NEW_CUSTOMER_LIMIT, offset));

    return this.streamingService.streamDataWithLimit(createFetchFunc, res, COMMON_CONSTANT.NEW_REFER_CUSTOMER_LIMIT);
  }

  @Get('used-vip-service-customers')
  @SseHeader()
  @Permissions([Permission.EXPORT_USED_VIP_SERVICE_CUSTOMER_REPORT])
  @AuthClaims()
  async getUserVIPServiceCustomers(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterUsedVIPServiceCustomerDto,
    @Res() res: Response,
  ) {
    const lastUpdateTime = await this.cacheManager.get<number>(this.getCacheKey('reportUsageVipService'));
    if (!lastUpdateTime &&
      (Date.now() >= new Date(filter.from).getTime() && Date.now() <= new Date(filter.to).getTime())
    ) {
      const startDay = moment.tz(TIMEZONE_VN).clone().startOf('day').toDate();
      const endDay = moment.tz(TIMEZONE_VN).clone().endOf('day').toDate();
      await this.reportMonitor.observeJob({
        callback: () => this.reportJob.reportUsageVipService(startDay, endDay),
        queryParams: {
          startDay,
          endDay,
        },
      });
      await this.cacheManager.set(this.getCacheKey('reportUsageVipService'), Date.now(), { ttl: 60 });
    }

    const createFetchFunc = (offset: number) => from(this.customerReportsService.getListUsedVIPServiceCustomers(user.platformId, filter, COMMON_CONSTANT.USED_VIP_SERVICE_CUSTOMER_LIMIT, offset));

    return this.streamingService.streamDataWithLimit(createFetchFunc, res, COMMON_CONSTANT.USED_VIP_SERVICE_CUSTOMER_LIMIT);
  }

  @Get('customer-channel')
  @SseHeader()
  @Permissions([Permission.EXPORT_CUSTOMER_CHANNEL_REPORT])
  @AuthClaims()
  async getReportByChannel(
    @GetUser() user: GetUserDto,
    @Res() res: Response,
    @Query() filter: FilterReportCustomerByChannelDto,
  ) {
    const newFilter: FilterReportCustomerByChannelParams = { ...filter };
    const today = moment();

    const fromDate = moment(filter.createdDateFrom);
    const toDate = moment(filter.createdDateTo);

    const isToday = today.valueOf() >= fromDate.valueOf() && today.valueOf() <= toDate.valueOf();
    if (isToday) {
      const warehouses = await this.reportsService.getCategories(user.platformId, {
        type: CategoryType.warehouse,
      });
      const branches = await this.reportsService.getCategories(user.platformId, {
        type: CategoryType.branch,
      });

      const branchIds = branches.filter((b) => !(b.metadata as { isTesting: boolean }).isTesting)?.map((b) => b.id) || [];
      const warehouseIds = warehouses.filter((w) => !(w.metadata as { isTesting: boolean }).isTesting)?.map((w) => w.id) || [];

      newFilter.branchIds = branchIds.length ? branchIds : undefined;
      newFilter.warehouseIds = warehouseIds.length ? warehouseIds : undefined;
    }

    const createFetchFunc = () => from(this.reportsService.reportCustomersByContactChannel(user.platformId, isToday, newFilter));

    return this.streamingService.streamDataWithLimit(createFetchFunc, res, COMMON_CONSTANT.DEFAULT_STREAMING_LIMIT);
  }

  @Get('stats-new-referred-customers')
  @SseHeader()
  @Permissions([Permission.EXPORT_STATS_NEW_REFERRED_CUSTOMERS_REPORT])
  @AuthClaims()
  async findStatsNewReferredCustomers(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterFindStatsNewReferredCustomersDto,
    @Res() res: Response,
  ) {
    const { branchIds } = filter;

    const branches = await this.reportsService.getCategories(user.platformId, { type: CategoryType.branch, ids: branchIds });

    const createFetchFunc = (branch: CateServiceCategory) => from(this.reportsService.findStatsNewReferredCustomers(user.platformId, branch, filter));

    return this.streamingService.streamDataWithRange(createFetchFunc, res, branches);
  }

  @Get('served-staff')
  @SseHeader()
  @Permissions([Permission.EXPORT_SERVED_STAFF_REPORT])
  @AuthClaims()
  async reportServedStaff(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterReportServedStaffDto,
    @Res() res: Response,
  ) {
    const { titleIds } = filter;
    const staffs = await this.reportsService.getStaffs(user.platformId, titleIds);

    const createFetchFunc = (staff: AuthServiceUser) => from(this.reportsService.reportServedStaff(user.platformId, staff, filter));

    return this.streamingService.streamDataWithRange(createFetchFunc, res, staffs);
  }

  @Get('served-staff-v2')
  @SseHeader()
  @Permissions([Permission.EXPORT_SERVED_STAFF_REPORT])
  @AuthClaims()
  async reportServedStaffV2(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterReportServedStaffDto,
    @Res() res: Response,
  ) {
    if (!filter?.branchIds?.length) {
      filter.branchIds = user.branchIds;
    }

    const createFetchFunc = (branchId: number) => from(this.reportsService.reportServedStaffV2({
      platformId: user.platformId,
      start: filter.from,
      end: filter.to,
      branchId,
      titleIds: filter.titleIds,
    }));
    return this.streamingService.streamDataWithRange(createFetchFunc, res, filter.branchIds);
  }

  @Get('customer-by-staff-assignments')
  @SseHeader()
  @Permissions([Permission.EXPORT_CUSTOMER_BY_STAFF_ASSIGNMENT_REPORT])
  @AuthClaims()
  async reportCustomerByStaffAssignments(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterCustomerByStaffAssignmentsDto,
    @Res() res: Response,
  ) {
    const { titleIds } = filter;
    const staffs = await this.reportsService.getAssisgnedStaffs(user.platformId, titleIds);

    const uniqueStaffIds = [...new Set(staffs.map((staff) => staff.staffId))];

    const branches = await this.reportsService.getCategories(user.platformId, { type: CategoryType.branch });

    const branchMapping = branches.reduce((acc, curr) => ({
      ...acc,
      [`B${curr.id}`]: `${COMMON_CONSTANT.BRANCH_NAME_PREFIX} ${curr.name}`,
    }), {});

    const MAPPING: Record<string, string> = {
      staffId: CUSTOMER_STAFF_ASSIGNMENT_MAPPING.staffId,
      staffName: CUSTOMER_STAFF_ASSIGNMENT_MAPPING.staffName,
      ...branchMapping,
      totalCount: CUSTOMER_STAFF_ASSIGNMENT_MAPPING.totalCount,
    };

    const createFetchFunc = (staffId: any) => from(this.reportsService.reportCustomerByStaffAssignments(user.platformId, filter, staffId, MAPPING));

    return this.streamingService.streamDataWithRange(createFetchFunc, res, uniqueStaffIds);
  }

  @Get('prescription')
  @SseHeader()
  @Permissions([Permission.EXPORT_PRESCRIPTION_REPORT])
  @AuthClaims()
  async getReportPrescription(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterReportPrescriptionDto,
    @Res() res: Response,
  ) {
    const lastUpdateTime = await this.cacheManager.get<number>(this.getCacheKey('reportMedicine'));
    if (!lastUpdateTime &&
      (Date.now() >= new Date(filter.from).getTime() && Date.now() <= new Date(filter.to).getTime())
    ) {
      const startDay = moment.tz(TIMEZONE_VN).clone().startOf('day').toDate();
      const endDay = moment.tz(TIMEZONE_VN).clone().endOf('day').toDate();
      await this.reportMonitor.observeJob({
        callback: () => this.reportJob.reportMedicine(startDay, endDay),
        queryParams: {
          startDay,
          endDay,
        },
      });
      await this.cacheManager.set(this.getCacheKey('reportMedicine'), Date.now(), { ttl: 60 });
    }

    if (!filter?.branchIds?.length) {
      filter.branchIds = user.branchIds;
    }

    const branches = await this.reportsService.getCategories(user.platformId, { type: CategoryType.branch });

    const branchMapping = branches.reduce((acc, branch) => ({
      ...acc,
      [`${branch.id}`]: branch.name,
    }), {});

    const createFetchFunc = (offset: number) => from(this.reportsService.reportPrescriptionItems(user.platformId, offset, COMMON_CONSTANT.PRESCRIPTION_ITEMS_LIMIT, filter, branchMapping));
    return this.streamingService.streamDataWithLimit(createFetchFunc, res, COMMON_CONSTANT.PRESCRIPTION_ITEMS_LIMIT);
  }

  @Get('outpatient')
  @SseHeader()
  @Permissions([Permission.EXPORT_OUTPATIENT_MEDICAL_RECORD_REPORT])
  @AuthClaims()
  async reportOutpatient(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterReportPrescriptionDto,
    @Res() res: Response,
  ) {
    if (!filter.branchIds?.length) {
      filter.branchIds = user.branchIds;
    }

    const createFetchFunc = (offset: number) => from(this.reportsService.reportOutpatient(user.platformId, offset, COMMON_CONSTANT.DEFAULT_STREAMING_LIMIT, filter));

    return this.streamingService.streamDataWithLimit(createFetchFunc, res, COMMON_CONSTANT.DEFAULT_STREAMING_LIMIT);
  }

  @Get('checkup')
  @SseHeader()
  @Permissions([Permission.EXPORT_CHECKUP_REPORT])
  @AuthClaims()
  async reportCheckup(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterCheckupDto,
    @Res() res: Response,
  ) {
    const lastUpdateTime = await this.cacheManager.get<number>(this.getCacheKey('reportMedicalExaminationBook'));
    if (!lastUpdateTime) {
      const startDay = moment.tz(TIMEZONE_VN).clone().startOf('day').toDate();
      const endDay = moment.tz(TIMEZONE_VN).clone().endOf('day').toDate();
      await this.reportMonitor.observeJob({
        callback: () => this.reportJob.reportMedicalExaminationBook(startDay, endDay),
        queryParams: {
          startDay,
          endDay,
        },
      });
      await this.cacheManager.set(this.getCacheKey('reportMedicalExaminationBook'), Date.now(), { ttl: 60 });
    }

    if (!filter.branchIds?.length) {
      filter.branchIds = user.branchIds;
    }

    const createFetchFunc = (offset: number) => from(this.reportsService.reportCheckup(user.platformId, filter, COMMON_CONSTANT.REPORT_CHECKUP_LIMIT, offset));

    return this.streamingService.streamDataWithLimit(createFetchFunc, res, COMMON_CONSTANT.REPORT_CHECKUP_LIMIT);
  }

  @Get('clinic-usage')
  @SseHeader()
  @Permissions([Permission.EXPORT_CLINIC_USAGE_REPORT, Permission.VIEW_CLINIC_USAGE_REPORT])
  @AuthClaims()
  async reportClinic(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterClinicDto,
    @Res() res: Response,
  ) {
    const createFetchFunc = (offset: number) => from(this.reportsService.reportClinic(user.platformId, filter, COMMON_CONSTANT.REPORT_CLINIC_LIMIT, offset));

    return this.streamingService.streamDataWithLimit(createFetchFunc, res, COMMON_CONSTANT.REPORT_CLINIC_LIMIT);
  }

  @Get('staff-clinic-usage')
  @SseHeader()
  @Permissions([Permission.EXPORT_STAFF_CLINIC_USAGE_REPORT, Permission.VIEW_STAFF_CLINIC_USAGE_REPORT])
  @AuthClaims()
  async reportStaffClinic(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterClinicDto,
    @Res() res: Response,
  ) {
    const createFetchFunc = (offset: number) => from(this.reportsService.reportStaffClinic(user.platformId, filter, COMMON_CONSTANT.REPORT_CLINIC_LIMIT, offset));

    return this.streamingService.streamDataWithLimit(createFetchFunc, res, COMMON_CONSTANT.REPORT_CLINIC_LIMIT);
  }

  @Get('commission-revenue-sale')
  @SseHeader()
  @Permissions([Permission.EXPORT_COMMISSION_REVENUE_SALE_REPORT, Permission.VIEW_COMMISSION_REVENUE_SALE_REPORT])
  @AuthClaims()
  async reportCommissionRevenueSale(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterReportServiceCommissionRevenueConsultantDto,
    @Res() res: Response,
  ) {
    const createFetchFunc = (offset: number) => from(this.reportsService.reportCommissionRevenueConsultant(
      user.platformId,
      'DETAIL_COMMISSION_SALE',
      { ...filter, type: 'SALE' },
      COMMON_CONSTANT.DEFAULT_STREAMING_LIMIT,
      offset,
    ));

    return this.streamingService.streamDataWithLimit(createFetchFunc, res, COMMON_CONSTANT.DEFAULT_STREAMING_LIMIT);
  }

  @Get('commission-revenue-nurse')
  @SseHeader()
  @Permissions([Permission.EXPORT_COMMISSION_REVENUE_NURSE_REPORT, Permission.VIEW_COMMISSION_REVENUE_NURSE_REPORT])
  @AuthClaims()
  async reportCommissionRevenueNurse(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterReportServiceCommissionRevenueConsultantDto,
    @Res() res: Response,
  ) {
    const createFetchFunc = (offset: number) => from(this.reportsService.reportCommissionRevenueConsultant(
      user.platformId,
      'DETAIL_COMMISSION_PHARMACIST',
      { ...filter, type: 'NURSE' },
      COMMON_CONSTANT.DEFAULT_STREAMING_LIMIT,
      offset,
    ));

    return this.streamingService.streamDataWithLimit(createFetchFunc, res, COMMON_CONSTANT.DEFAULT_STREAMING_LIMIT);
  }

  @Get('kiosk-viet-new-customers')
  @SseHeader()
  @Permissions([Permission.EXPORT_KIOSK_VIET_NEW_CUSTOMERS_REPORT])
  @AuthClaims()
  async reportKioskVietNewCustomers(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterReportKioskDto,
    @Res() res: Response,
  ) {
    const lastUpdateTime = await this.cacheManager.get<number>(this.getCacheKey('reportKioskVietNewCustomers'));
    if (!lastUpdateTime &&
      (Date.now() >= new Date(filter.from).getTime() && Date.now() <= new Date(filter.to).getTime())
    ) {
      const startDay = moment.tz(TIMEZONE_VN).clone().startOf('day').toDate();
      const endDay = moment.tz(TIMEZONE_VN).clone().endOf('day').toDate();
      await this.reportMonitor.observeJob({
        callback: () => this.reportJob.reportKioskVietNewCustomers(startDay, endDay),
        queryParams: {
          startDay,
          endDay,
        },
      });
      await this.cacheManager.set(this.getCacheKey('reportKioskVietNewCustomers'), Date.now(), { ttl: 60 });
    }

    if (!filter.branchIds?.length) {
      filter.branchIds = user.branchIds;
    }

    const createFetchFunc = (offset: number) => from(this.reportsService.reportKioskVietNewCustomers(user.platformId, COMMON_CONSTANT.DEFAULT_LIMIT_RECORD, offset, filter));

    return this.streamingService.streamDataWithLimit(createFetchFunc, res, COMMON_CONSTANT.DEFAULT_LIMIT_RECORD);
  }

  @Get('kiosk-viet-export')
  @SseHeader()
  @Permissions([Permission.EXPORT_KIOSK_VIET_EXPORT_REPORT])
  @AuthClaims()
  async reportKioskVietExport(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterReportKioskDto,
    @Res() res: Response,
  ) {
    const lastUpdateTime = await this.cacheManager.get<number>(this.getCacheKey('reportKioskVietExport'));
    if (!lastUpdateTime &&
      (Date.now() >= new Date(filter.from).getTime() && Date.now() <= new Date(filter.to).getTime())
    ) {
      const startDay = moment.tz(TIMEZONE_VN).clone().startOf('day').toDate();
      const endDay = moment.tz(TIMEZONE_VN).clone().endOf('day').toDate();
      await this.reportMonitor.observeJob({
        callback: () => this.reportJob.reportKioskVietExport(startDay, endDay),
        queryParams: {
          startDay,
          endDay,
        },
      });
      await this.cacheManager.set(this.getCacheKey('reportKioskVietExport'), Date.now(), { ttl: 60 });
    }

    if (!filter.branchIds?.length) {
      filter.branchIds = user.branchIds;
    }

    const createFetchFunc = (offset: number) => from(this.reportsService.reportKioskVietExport(user.platformId, COMMON_CONSTANT.DEFAULT_LIMIT_RECORD, offset, filter));

    return this.streamingService.streamDataWithLimit(createFetchFunc, res, COMMON_CONSTANT.DEFAULT_LIMIT_RECORD);
  }

  @Get('kiosk-viet-stocks')
  @SseHeader()
  @Permissions([Permission.EXPORT_KIOSK_VIET_STOCKS_REPORT])
  @AuthClaims()
  async reportKioskVietStocks(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterReportKioskStocksDto,
    @Res() res: Response,
  ) {
    await this.reportMonitor.observeJob({
      callback: () => this.reportJob.reportKioskVietStock(),
      queryParams: {
        filter,
      },
    });

    const createFetchFunc = (offset: number) => from(this.reportsService.reportKioskVietStocks(user.platformId, COMMON_CONSTANT.DEFAULT_LIMIT_RECORD, offset, filter));

    return this.streamingService.streamDataWithLimit(createFetchFunc, res, COMMON_CONSTANT.DEFAULT_LIMIT_RECORD);
  }

  @Get('misa')
  @SseHeader()
  @Permissions([Permission.EXPORT_MISA_REPORT])
  @AuthClaims()
  async reportMisa(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterReportKioskDto,
    @Res() res: Response,
  ) {
    const lastUpdateTime = await this.cacheManager.get<number>(this.getCacheKey('reportMisa'));
    const now = moment.tz(TIMEZONE_VN);
    const diffMs = lastUpdateTime ? (Date.now() - lastUpdateTime) : Infinity;
    const fiveMinutes = 5 * 60 * 1000;

    if (diffMs >= fiveMinutes && filter.from <= now.toDate() && filter.to >= now.toDate()) {
      let startDay: Date;
      let endDay: Date;

      if (now.hour() < 8) {
        // Nếu trước 8h thì chạy 0h -> 8h
        startDay = moment.tz(TIMEZONE_VN).clone().startOf('day').toDate();
        endDay = moment.tz(TIMEZONE_VN).clone().hour(8).startOf('hour').toDate();
      } else {
        // Nếu sau 8h thì chạy theo từng giờ
        const currentHour = now.minute() >= 1 ? now.hour() : now.hour() - 1;

        // Đảm bảo currentHour >= 8
        const fromHour = Math.max(currentHour, 8);

        startDay = moment.tz(TIMEZONE_VN).clone().hour(fromHour).subtract(2, 'hours').startOf('hour').toDate();
        endDay = moment.tz(TIMEZONE_VN).clone().hour(fromHour + 1).startOf('hour').toDate();
      }

      await this.reportMonitor.observeJob({
        callback: () => this.reportJob.reportMisa(startDay, endDay),
        queryParams: {
          startDay,
          endDay,
        },
      });

      await this.cacheManager.set(this.getCacheKey('reportMisa'), Date.now(), { ttl: 120 });
    }

    const paymentMethods = (await this.reportsService.getCategories(user.platformId, { type: CategoryType.payment_method }));

    const sortedPaymentMethods = paymentMethods.sort((a, b) => a.id - b.id).filter((one) => one.name !== PAYMENT_METHODS.LOYALTY_POINT);

    const cashMethod = sortedPaymentMethods.find((one) => one.name === 'Tiền mặt');
    const cashMethodIndex = sortedPaymentMethods.findIndex((one) => one.name === 'Tiền mặt');

    if (cashMethodIndex > -1) {
      sortedPaymentMethods.splice(cashMethodIndex, 1);
      sortedPaymentMethods.unshift(cashMethod);
    }
    const paymentMethodMapping = sortedPaymentMethods.reduce((acc, currMethod) => ({
      ...acc,
      [`P${currMethod.id}`]: currMethod.name,
    }), {});

    const MAPPING: Record<string, string> = {
      ...(MISA),
      ...paymentMethodMapping,
      productGroups: 'Nhóm sản phẩm',
      paidByCashOrLoyalty: `${PAYMENT_METHODS.CASH} + ${PAYMENT_METHODS.LOYALTY_POINT}`,
    };

    if (!filter.branchIds?.length) {
      filter.branchIds = user.branchIds;
    }

    const createFetchFunc = (offset: number) => from(this.reportsService.reportMisa(user.platformId, COMMON_CONSTANT.DEFAULT_LIMIT_RECORD, offset, filter, MAPPING));

    return this.streamingService.streamDataWithLimit(createFetchFunc, res, COMMON_CONSTANT.DEFAULT_LIMIT_RECORD);
  }

  @Get('misa-1')
  @SseHeader()
  @Permissions([Permission.EXPORT_MISA_REPORT_1])
  @AuthClaims()
  async reportMisaType1(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterReportKioskDto,
    @Res() res: Response,
  ) {
    const lastUpdateTime = await this.cacheManager.get<number>(this.getCacheKey('reportMisa'));
    if (!lastUpdateTime &&
      (Date.now() >= new Date(filter.from).getTime() && Date.now() <= new Date(filter.to).getTime())
    ) {
      const startDay = moment.tz(TIMEZONE_VN).clone().startOf('day').toDate();
      const endDay = moment.tz(TIMEZONE_VN).clone().endOf('day').toDate();
      await this.reportMonitor.observeJob({
        callback: () => this.reportJob.reportMisa(startDay, endDay),
        queryParams: {
          startDay,
          endDay,
        },
      });
      await this.cacheManager.set(this.getCacheKey('reportMisa'), Date.now(), { ttl: 60 });
    }

    const MAPPING: Record<string, string> = {
      ...(MISA),
      productGroups: 'Nhóm sản phẩm',
      paidByCashOrLoyalty: `${PAYMENT_METHODS.CASH} + ${PAYMENT_METHODS.LOYALTY_POINT}`,
    };

    if (!filter.branchIds?.length) {
      filter.branchIds = user.branchIds;
    }

    const createFetchFunc = (offset: number) => from(this.reportsService.reportMisaType1(user.platformId, COMMON_CONSTANT.DEFAULT_LIMIT_RECORD, offset, filter, MAPPING));

    return this.streamingService.streamFilteredDataWithLimit(createFetchFunc, res, COMMON_CONSTANT.DEFAULT_LIMIT_RECORD);
  }

  @Get('misa-2')
  @SseHeader()
  @Permissions([Permission.EXPORT_MISA_REPORT_2])
  @AuthClaims()
  async reportMisaType2(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterReportKioskDto,
    @Res() res: Response,
  ) {
    const lastUpdateTime = await this.cacheManager.get<number>(this.getCacheKey('reportMisa'));
    if (!lastUpdateTime &&
      (Date.now() >= new Date(filter.from).getTime() && Date.now() <= new Date(filter.to).getTime())
    ) {
      const startDay = moment.tz(TIMEZONE_VN).clone().startOf('day').toDate();
      const endDay = moment.tz(TIMEZONE_VN).clone().endOf('day').toDate();
      await this.reportMonitor.observeJob({
        callback: () => this.reportJob.reportMisa(startDay, endDay),
        queryParams: {
          startDay,
          endDay,
        },
      });
      await this.cacheManager.set(this.getCacheKey('reportMisa'), Date.now(), { ttl: 60 });
    }

    const paymentMethods = (await this.reportsService.getCategories(user.platformId, { type: CategoryType.payment_method }));

    const sortedPaymentMethods = paymentMethods.sort((a, b) => a.id - b.id).filter((one) => one.name !== PAYMENT_METHODS.LOYALTY_POINT);

    const cashMethod = sortedPaymentMethods.find((one) => one.name === PAYMENT_METHODS.CASH);
    const cashMethodIndex = sortedPaymentMethods.findIndex((one) => one.name === PAYMENT_METHODS.CASH);

    if (cashMethodIndex > -1) {
      sortedPaymentMethods.splice(cashMethodIndex, 1);
      sortedPaymentMethods.unshift(cashMethod);
    }
    const paymentMethodMapping = sortedPaymentMethods.reduce((acc, currMethod) => ({
      ...acc,
      [`P${currMethod.id}`]: currMethod.name,
    }), {});

    const MAPPING: Record<string, string> = {
      ...(MISA),
      ...paymentMethodMapping,
      productGroups: 'Nhóm sản phẩm',
      paidByCashOrLoyalty: `${PAYMENT_METHODS.CASH} + ${PAYMENT_METHODS.LOYALTY_POINT}`,
    };

    if (!filter.branchIds?.length) {
      filter.branchIds = user.branchIds;
    }

    const createFetchFunc = (offset: number) => from(this.reportsService.reportMisaType2(user.platformId, COMMON_CONSTANT.DEFAULT_LIMIT_RECORD, offset, filter, MAPPING, cashMethod.id));

    return this.streamingService.streamFilteredDataWithLimit(createFetchFunc, res, COMMON_CONSTANT.DEFAULT_LIMIT_RECORD);
  }

  @Get('staff-commission-order')
  @SseHeader()
  @Permissions([Permission.EXPORT_STAFF_COMMISION_ORDER_REPORT, Permission.VIEW_STAFF_COMMISSION_ORDER_REPORT])
  @AuthClaims()
  async reportStaffCommissionByOrder(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterStaffCommissionByOrderDto,
    @Res() res: Response,
  ) {
    const createFetchFunc = (offset: number) => from(this.reportsService.reportStaffCommissionByOrder(user.platformId, filter, COMMON_CONSTANT.REPORT_STAFF_COMMISSION_BY_ORDER_LIMIT, offset));

    return this.streamingService.streamDataWithLimit(createFetchFunc, res, COMMON_CONSTANT.REPORT_STAFF_COMMISSION_BY_ORDER_LIMIT);
  }

  @Get('staff-commission-order-group-staff')
  @SseHeader()
  @Permissions([Permission.EXPORT_STAFF_COMMISION_ORDER_GROUP_STAFF_REPORT, Permission.VIEW_STAFF_COMMISSION_ORDER_GROUP_STAFF_REPORT])
  @AuthClaims()
  async reportStaffCommissionByOrderGroupStaff(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterStaffCommissionByOrderDto,
    @Res() res: Response,
  ) {
    const createFetchFunc = (offset: number) => from(this.reportsService.reportStaffCommissionByOrderGroupStaff(
      user.platformId,
      filter,
      COMMON_CONSTANT.REPORT_STAFF_COMMISSION_BY_ORDER_GROUP_STAFF_LIMIT,
      offset,
    ));

    return this.streamingService.streamDataWithLimit(createFetchFunc, res, COMMON_CONSTANT.REPORT_STAFF_COMMISSION_BY_ORDER_GROUP_STAFF_LIMIT);
  }

  @Get('staff-commission-order-group-product')
  @SseHeader()
  @Permissions([Permission.EXPORT_STAFF_COMMISION_ORDER_GROUP_PRODUCT_REPORT, Permission.VIEW_STAFF_COMMISSION_ORDER_GROUP_PRODUCT_REPORT])
  @AuthClaims()
  async reportStaffCommissionByOrderGroupProduct(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterStaffCommissionByOrderDto,
    @Res() res: Response,
  ) {
    const createFetchFunc = (offset: number) => from(this.reportsService.reportStaffCommissionByOrderGroupProduct(
      user.platformId,
      filter,
      COMMON_CONSTANT.REPORT_STAFF_COMMISSION_BY_ORDER_GROUP_STAFF_LIMIT,
      offset,
    ));

    return this.streamingService.streamDataWithLimit(createFetchFunc, res, COMMON_CONSTANT.REPORT_STAFF_COMMISSION_BY_ORDER_GROUP_STAFF_LIMIT);
  }

  @Get('first-order-commissions')
  @Permissions([Permission.EXPORT_FIRST_ORDER_COMMISSIONS_REPORT, Permission.VIEW_FIRST_ORDER_COMMISSIONS_REPORT])
  @SseHeader()
  @AuthClaims()
  async getCommissionOfFirstOrder(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterReportFirstOrderCommissionsDto,
    @Res() res: Response,
  ) {
    const createFetchFunc = (offset: number) => from(this.reportsService.reportFirstOrderCommissions({
      from: filter.from,
      to: filter.to,
      platformId: user.platformId,
      titleIds: filter.titleIds,
      staffIds: filter.staffIds,
      offset,
      limit: COMMON_CONSTANT.DEFAULT_STREAMING_LIMIT,
    }));

    return this.streamingService.streamDataWithLimit(createFetchFunc, res, COMMON_CONSTANT.DEFAULT_STREAMING_LIMIT);
  }

  @Get('first-vip-purchase-group')
  @Permissions([Permission.EXPORT_FIRST_VIP_PURCHASE_GROUP_REPORT, Permission.VIEW_FIRST_VIP_PURCHASE_GROUP_REPORT])
  @SseHeader()
  @AuthClaims()
  async firstVipPurchaseGroup(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterVipPurchaseGroupDto,
    @Res() res: Response,
  ) {
    const createFetchFunc = (offset: number) => from(this.reportsService.reportFirstVipPurchaseGroup(user.platformId, filter, offset, COMMON_CONSTANT.DEFAULT_STREAMING_LIMIT));
    return this.streamingService.streamDataWithLimit(createFetchFunc, res, COMMON_CONSTANT.DEFAULT_STREAMING_LIMIT);
  }

  @Get('repeat-vip-purchase-group')
  @Permissions([Permission.EXPORT_REPEATE_VIP_PURCHASE_GROUP_REPORT, Permission.VIEW_REPEAT_VIP_PURCHASE_GROUP_REPORT])
  @SseHeader()
  @AuthClaims()
  async repeatVipPurchaseGroup(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterVipPurchaseGroupDto,
    @Res() res: Response,
  ) {
    const createFetchFunc = (offset: number) => from(this.reportsService.reportRepeatVipPurchaseGroup(user.platformId, filter, offset, COMMON_CONSTANT.DEFAULT_STREAMING_LIMIT));
    return this.streamingService.streamDataWithLimit(createFetchFunc, res, COMMON_CONSTANT.DEFAULT_STREAMING_LIMIT);
  }

  @Get('general-pharmacist')
  @Permissions([Permission.EXPORT_GENERAL_PHARMACIST_REPORT, Permission.VIEW_GENERAL_PHARMACIST_REPORT])
  @SseHeader()
  @AuthClaims()
  async generalPharmacist(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterGeneralPharmacistDto,
    @Res() res: Response,
  ) {
    const createFetchFunc = (offset: number) => from(this.reportsService.reportGeneralPharmacist(user.platformId, filter, offset, COMMON_CONSTANT.REPORT_LIMIT));
    return this.streamingService.streamDataWithLimit(createFetchFunc, res, COMMON_CONSTANT.REPORT_LIMIT);
  }

  @Get('general-sale')
  @Permissions([Permission.EXPORT_GENERAL_SALE_REPORT, Permission.VIEW_GENERAL_SALE_REPORT])
  @SseHeader()
  @AuthClaims()
  async generalSale(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterGeneralPharmacistDto,
    @Res() res: Response,
  ) {
    const createFetchFunc = (offset: number) => from(this.reportsService.reportGeneralSale(user.platformId, filter, offset, COMMON_CONSTANT.REPORT_LIMIT));
    return this.streamingService.streamDataWithLimit(createFetchFunc, res, COMMON_CONSTANT.REPORT_LIMIT);
  }

  @Get('product-repurchase-reminder')
  @Permissions([Permission.EXPORT_PRODUCT_REPURCHASE_REMINDER_REPORT])
  @SseHeader()
  @AuthClaims()
  async reportProductRepurchaseReminder(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterReportProductRepurchaseReminderDto,
    @Res() res: Response,
  ) {
    if (!filter.branchIds?.length) {
      filter.branchIds = user.branchIds;
    }

    const createFetchFunc = (offset: number) => from(this.reportsService.reportProductRepurchaseReminder(user.platformId, filter, offset, COMMON_CONSTANT.REPORT_LIMIT));
    return this.streamingService.streamDataWithLimit(createFetchFunc, res, COMMON_CONSTANT.REPORT_LIMIT);
  }

  @Get('orders-by-branch-for-assigned-staff')
  @Permissions([Permission.EXPORT_ORDERS_BY_BRANCH_FOR_ASSIGNED_STAFF_REPORT])
  @SseHeader()
  @AuthClaims()
  async reportOrdersByBranchForAssignedStaff(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterReportOrdersByBranchForAssignedStaffDto,
    @Res() res: Response,
  ) {
    const lastUpdateTime = await this.cacheManager.get<number>(this.getCacheKey('reportOrdersByBranchForAssignedStaff'));
    if (!lastUpdateTime &&
      (Date.now() >= new Date(filter.from).getTime() && Date.now() <= new Date(filter.to).getTime())
    ) {
      const startDay = moment.tz(TIMEZONE_VN).clone().startOf('day').toDate();
      const endDay = moment.tz(TIMEZONE_VN).clone().endOf('day').toDate();
      await this.reportMonitor.observeJob({
        callback: () => this.reportJob.reportOrdersByBranchForAssignedStaff(startDay, endDay),
        queryParams: {
          startDay,
          endDay,
        },
      });
      await this.cacheManager.set(this.getCacheKey('reportOrdersByBranchForAssignedStaff'), Date.now(), { ttl: 60 });
    }

    const branches = (await this.reportsService.getCategories(user.platformId, { type: CategoryType.branch, ids: filter.branchIds ?? [] }));

    const branchMapping = branches.reduce((acc, curBranch) => ({
      ...acc,
      [`B${curBranch.id}`]: curBranch.name,
    }), {});

    const MAPPING: Record<string, string> = {
      ...ORDER_BY_BRANCH_FOR_ASSIGNED_STAFF_MAPPING,
      ...branchMapping,
      totalOrderCount: 'Tổng số hóa đơn',
    };

    const createFetchFunc = () => from(this.reportsService.reportOrdersByBranchForAssignedStaff(user.platformId, filter, MAPPING));

    return this.streamingService.streamDataWithLimit(createFetchFunc, res, COMMON_CONSTANT.REPORT_LIMIT);
  }

  @Get('export-transaction')
  @AuthClaims()
  @SseHeader()
  async exportWarehouseExportTransaction(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterExportTransactionDto,
    @Res() res: Response,
  ) {
    const createFetchFunc = (offset: number) => from(this.reportsService.reportExportTransaction(user.platformId, filter, offset, COMMON_CONSTANT.REPORT_LIMIT));

    return this.streamingService.streamDataWithLimit(createFetchFunc, res, COMMON_CONSTANT.REPORT_LIMIT);
  }

  @Get('import-transaction')
  @AuthClaims()
  @SseHeader()
  async exportWarehouseImportTransaction(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterImportTransactionDto,
    @Res() res: Response,
  ) {
    const createFetchFunc = (offset: number) => from(this.reportsService.reportImportTransaction(user.platformId, filter, offset, COMMON_CONSTANT.REPORT_LIMIT));

    return this.streamingService.streamDataWithLimit(createFetchFunc, res, 1000);
  }

  @Get('warehouse-inventory')
  @Permissions([Permission.EXPORT_WAREHOUSE_INVENTORY_REPORT])
  @AuthClaims()
  @SseHeader()
  async exportWarehouseInventory(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterWarehouseInventoryDto,
    @Res() res: Response,
  ) {
    const cacheKey = this.getCacheKey('reportWarehouseInventory');
    const lastUpdateTime = await this.cacheManager.get<number>(cacheKey);

    const inputDate = moment(filter.date).tz(TIMEZONE_VN);
    const currentDate = moment().tz(TIMEZONE_VN);
    const isToday = inputDate.isSame(currentDate, 'day');

    const now = Date.now();

    if (isToday && (!lastUpdateTime || now - lastUpdateTime > COMMON_CONSTANT.ONE_MINUTE)) {
      const startDay = moment.tz(TIMEZONE_VN).clone().startOf('day').toDate();
      const endDay = moment.tz(TIMEZONE_VN).clone().endOf('day').toDate();

      await this.reportMonitor.observeJob({
        callback: () => this.reportJob.reportServiceWarehouseInventory(startDay, endDay),
        queryParams: {
          startDay,
          endDay,
        },
      });

      // Cache will be updated by reportServiceWarehouseInventory after completion
    }

    const createFetchFunc = (offset: number) => from(this.reportsService.reportWarehouseInventory(user.platformId, filter, offset, COMMON_CONSTANT.REPORT_LIMIT));

    return this.streamingService.streamDataWithLimit(createFetchFunc, res, COMMON_CONSTANT.REPORT_LIMIT);
  }

  @Get('summary-warehouse-inventory')
  @Permissions([Permission.EXPORT_WAREHOUSE_INVENTORY_REPORT])
  @AuthClaims()
  @SseHeader()
  async exportSummaryWarehouseInventory(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterSummaryWarehouseInventoryDto,
    @Res() res: Response,
  ) {
    const lastUpdateTime = await this.cacheManager.get<number>(this.getCacheKey('reportSummaryWarehouseInventory'));
    const currentDate = moment.tz(TIMEZONE_VN);
    const monthStr = String(filter.month).padStart(2, '0');
    const inputDate = moment.tz(`${filter.year}-${monthStr}-01`, TIMEZONE_VN);
    const isCurrentMonth = currentDate.isSame(inputDate, 'month') && currentDate.isSame(inputDate, 'year');
    if (!lastUpdateTime && isCurrentMonth) {
      const startDay = moment.tz(TIMEZONE_VN).clone().startOf('day').toDate();
      const endDay = moment.tz(TIMEZONE_VN).clone().endOf('day').toDate();
      await this.reportMonitor.observeJob({
        callback: () => this.reportJob.reportServiceWarehouseInventory(startDay, endDay),
        queryParams: {
          startDay,
          endDay,
        },
      });
      await this.cacheManager.set(this.getCacheKey('reportWarehouseInventory'), Date.now(), { ttl: 60 });
    }

    const createFetchFunc = (offset: number) => from(this.reportsService.reportSummaryWarehouseInventory(user.platformId, filter, offset, COMMON_CONSTANT.REPORT_LIMIT));

    return this.streamingService.streamDataWithLimit(createFetchFunc, res, COMMON_CONSTANT.REPORT_LIMIT);
  }

  @Get('customer-late-arrival')
  @Permissions([Permission.EXPORT_CUSTOMER_LATE_ARRIVAL_REPORT])
  @SseHeader()
  @AuthClaims()
  async reportCustomerLateArrival(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterCustomerLateArrivalDto,
    @Res() res: Response,
  ) {
    const createFetchFunc = (offset: number) => from(this.reportsService.exportReportCustomerLateArrival(user.platformId, filter, offset, COMMON_CONSTANT.REPORT_LIMIT));

    return this.streamingService.streamDataWithLimit(createFetchFunc, res, COMMON_CONSTANT.REPORT_LIMIT);
  }
}
