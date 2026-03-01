import { COMMON_CONSTANT, Permission, REPORT_TYPES } from '@n-constants';
import { AuthClaims, GetUser, Permissions } from '@n-decorators';
import { GetUserDto, PaginationParamsDto } from '@n-dtos';
import {
  Body,
  Controller, Get,
  Inject,
  Injectable,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

import { FilterReportFirstOrderCommissionsDto } from '@n-modules/report-service/dto/filter-first-order-commissions.dto';
import {
  FilterStaffCommissionByOrderDto,
} from '@n-modules/report-service/dto/filter-report-staff-commission-by-order.dto';
import { FilterGeneralPharmacistDto } from './dto/filter-general-pharmacist.dto';
// import { FilterReportCustomerPerStaffDto } from './dto/filter-report-customer-by-staff.dto';
import { FilterReportBranchRevenueSummaryDto } from './dto/filter-report-branch-revenue-summary.dto';
import { FilterClinicDto } from './dto/filter-report-clinic.dto';
import { FilterReportServiceCommissionRevenueConsultantDto } from './dto/filter-report-commission-revenue-consultant';
import { FilterReportRevenueVariationDto } from './dto/filter-report-revenue-variation.dto';
import { FilterReportSummaryDto } from './dto/filter-report-summary.dto';
import { FilterVipPurchaseGroupDto } from './dto/filter-vip-purchase-group.dto';
import { UpdateServiceUsageDto } from './dto/update-service-usage.dto';
import { ViewAllStaffGuard } from './guards/view-all-staff.guard';
import { ReportsService } from './reports.service';
import { FilterCustomerLateArrivalDto } from './dto/filter-customer-late-arrival.dto';
import { UpdateCustomerAttritionReasonDto } from './dto/update-customer-attrition-reason.dto';
import { UpdateCustomerAttritionBasisDto } from './dto/update-customer-attrition-basis.dto';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { ReportJob } from './jobs/report.job';
import { ReportMonitor } from './jobs/report.monitor';
import { TIMEZONE_VN } from '../../constants/timezone.constant';
import { Cache } from 'cache-manager';
import moment from 'moment-timezone';
import { FilterReportCapacityDto } from './dto/filter-report-capacity.dto';
import { FilterReportCapacityClinicDto } from './dto/filter-report-capacity-clinic.dto';

@Controller('report')
@ApiTags('Report')
@Injectable()
export class ReportController {
  constructor(
    private readonly reportsService: ReportsService,
    private readonly viewAllStaffGuard: ViewAllStaffGuard,
    private readonly reportJob: ReportJob,
    private readonly reportMonitor: ReportMonitor,
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
  ) { }


  private getCacheKey(reportName: string) {
    return `${reportName}_lastUpdateTime`;
  }

  // Chi tiết tiền thưởng của điều dưỡng
  @Get('clinic-usage')
  @Permissions([Permission.VIEW_CLINIC_USAGE_REPORT])
  @AuthClaims()
  async reportClinic(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterClinicDto,
    @Query() pagination: PaginationParamsDto,
  ) {
    const hasViewAllPermission = await this.viewAllStaffGuard.hasViewAllStaffPermission(user.id);

    if (!hasViewAllPermission || !filter.staffIds || filter.staffIds?.length === 0) {
      filter.staffIds = [user.id];
    }

    const { page, pageSize } = pagination;
    return this.reportsService.viewReportClinic(user.platformId, filter, page, pageSize);
  }

  @Get('sum-clinic-usage')
  @Permissions([Permission.VIEW_CLINIC_USAGE_REPORT])
  @AuthClaims()
  async sumReportClinic(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterClinicDto,
  ) {
    const hasViewAllPermission = await this.viewAllStaffGuard.hasViewAllStaffPermission(user.id);

    if (!hasViewAllPermission || !filter.staffIds || filter.staffIds?.length === 0) {
      filter.staffIds = [user.id];
    }

    return this.reportsService.sumReportClinic(user.platformId, filter);
  }

  // Tổng tiền thưởng của điều dưỡng
  @Get('staff-clinic-usage')
  @Permissions([Permission.VIEW_STAFF_CLINIC_USAGE_REPORT])
  @AuthClaims()
  async reportStaffClinic(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterClinicDto,
    @Query() pagination: PaginationParamsDto,
  ) {
    const hasViewAllPermission = await this.viewAllStaffGuard.hasViewAllStaffPermission(user.id);

    if (!hasViewAllPermission || !filter.staffIds || filter.staffIds?.length === 0) {
      filter.staffIds = [user.id];
    }

    const { page, pageSize } = pagination;
    return this.reportsService.viewReportStaffClinic(user.platformId, filter, page, pageSize);
  }

  @Get('sum-staff-clinic-usage')
  @Permissions([Permission.VIEW_STAFF_CLINIC_USAGE_REPORT])
  @AuthClaims()
  async sumReportStaffClinic(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterClinicDto,
  ) {
    const hasViewAllPermission = await this.viewAllStaffGuard.hasViewAllStaffPermission(user.id);

    if (!hasViewAllPermission || !filter.staffIds || filter.staffIds?.length === 0) {
      filter.staffIds = [user.id];
    }

    return this.reportsService.sumReportStaffClinic(user.platformId, filter);
  }

  // Chi tiết tiền thưởng của bác sĩ
  @Get('staff-commission-order')
  @Permissions([Permission.VIEW_STAFF_COMMISSION_ORDER_REPORT])
  @AuthClaims()
  async reportStaffCommissionByOrder(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterStaffCommissionByOrderDto,
    @Query() pagination: PaginationParamsDto,
  ) {
    const hasViewAllPermission = await this.viewAllStaffGuard.hasViewAllStaffPermission(user.id);

    if (!hasViewAllPermission || !filter.staffIds || filter.staffIds?.length === 0) {
      filter.staffIds = [user.id];
    }

    const { page, pageSize } = pagination;
    return this.reportsService.viewReportStaffCommissionByOrder(user.platformId, filter, page, pageSize);
  }

  @Get('sum-staff-commission-order')
  @Permissions([Permission.VIEW_STAFF_COMMISSION_ORDER_REPORT])
  @AuthClaims()
  async sumReportStaffCommissionByOrder(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterStaffCommissionByOrderDto,
  ) {
    const hasViewAllPermission = await this.viewAllStaffGuard.hasViewAllStaffPermission(user.id);

    if (!hasViewAllPermission || !filter.staffIds || filter.staffIds?.length === 0) {
      filter.staffIds = [user.id];
    }

    return this.reportsService.sumReportStaffCommissionByOrder(user.platformId, filter);
  }

  // Tổng tiền thưởng của bác sĩ
  @Get('staff-commission-order-group-staff')
  @Permissions([Permission.VIEW_STAFF_COMMISSION_ORDER_GROUP_STAFF_REPORT])
  @AuthClaims()
  async reportStaffCommissionByOrderGroupStaff(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterStaffCommissionByOrderDto,
    @Query() pagination: PaginationParamsDto,
  ) {
    const hasViewAllPermission = await this.viewAllStaffGuard.hasViewAllStaffPermission(user.id);

    if (!hasViewAllPermission || !filter.staffIds || filter.staffIds?.length === 0) {
      filter.staffIds = [user.id];
    }

    const { page, pageSize } = pagination;

    return this.reportsService.viewReportStaffCommissionByOrderGroupStaff(
      user.platformId,
      filter,
      page,
      pageSize,
    );
  }

  @Get('sum-staff-commission-order-group-staff')
  @Permissions([Permission.VIEW_STAFF_COMMISSION_ORDER_GROUP_STAFF_REPORT])
  @AuthClaims()
  async sumReportStaffCommissionByOrderGroupStaff(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterStaffCommissionByOrderDto,
  ) {
    const hasViewAllPermission = await this.viewAllStaffGuard.hasViewAllStaffPermission(user.id);

    if (!hasViewAllPermission || !filter.staffIds || filter.staffIds?.length === 0) {
      filter.staffIds = [user.id];
    }

    return this.reportsService.sumReportStaffCommissionByOrderGroupStaff(
      user.platformId,
      filter,
    );
  }

  // Tổng hoa hồng của bác sĩ theo tổng sản phẩm
  @Get('staff-commission-order-group-product')
  @Permissions([Permission.VIEW_STAFF_COMMISSION_ORDER_GROUP_PRODUCT_REPORT])
  @AuthClaims()
  async reportStaffCommissionByOrderGroupProduct(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterStaffCommissionByOrderDto,
    @Query() pagination: PaginationParamsDto,
  ) {
    const hasViewAllPermission = await this.viewAllStaffGuard.hasViewAllStaffPermission(user.id);

    if (!hasViewAllPermission || !filter.staffIds || filter.staffIds?.length === 0) {
      filter.staffIds = [user.id];
    }

    const { page, pageSize } = pagination;
    return this.reportsService.viewReportStaffCommissionByOrderGroupProduct(
      user.platformId,
      filter,
      page,
      pageSize,
    );
  }

  @Get('sum-staff-commission-order-group-product')
  @Permissions([Permission.VIEW_STAFF_COMMISSION_ORDER_GROUP_STAFF_REPORT])
  @AuthClaims()
  async sumReportStaffCommissionByOrderGroupProduct(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterStaffCommissionByOrderDto,
  ) {
    const hasViewAllPermission = await this.viewAllStaffGuard.hasViewAllStaffPermission(user.id);

    if (!hasViewAllPermission || !filter.staffIds || filter.staffIds?.length === 0) {
      filter.staffIds = [user.id];
    }

    return this.reportsService.sumReportStaffCommissionByOrderGroupProduct(
      user.platformId,
      filter,
    );
  }

  // Hoa hồng đơn đầu tiên
  @Get('first-order-commissions')
  @Permissions([Permission.VIEW_FIRST_ORDER_COMMISSIONS_REPORT])
  @AuthClaims()
  async getCommissionOfFirstOrder(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterReportFirstOrderCommissionsDto,
    @Query() pagination: PaginationParamsDto,
  ) {
    const hasViewAllPermission = await this.viewAllStaffGuard.hasViewAllStaffPermission(user.id);

    if (!hasViewAllPermission || !filter.staffIds || filter.staffIds?.length === 0) {
      filter.staffIds = [user.id];
    }

    const { page, pageSize } = pagination;
    return this.reportsService.viewReportFirstOrderCommissions(
      {
        from: filter.from,
        to: filter.to,
        platformId: user.platformId,
        titleIds: filter.titleIds,
        staffIds: filter.staffIds,
        offset: 0,
        limit: 0,
        search: filter.search,
      },
      page,
      pageSize,
    );
  }

  @Get('sum-first-order-commissions')
  @Permissions([Permission.VIEW_FIRST_ORDER_COMMISSIONS_REPORT])
  @AuthClaims()
  async sumCommissionOfFirstOrder(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterReportFirstOrderCommissionsDto,
    @Query() pagination: PaginationParamsDto,
  ) {
    const hasViewAllPermission = await this.viewAllStaffGuard.hasViewAllStaffPermission(user.id);

    if (!hasViewAllPermission || !filter.staffIds || filter.staffIds?.length === 0) {
      filter.staffIds = [user.id];
    }

    const { page, pageSize } = pagination;
    return this.reportsService.sumReportFirstOrderCommissions(
      {
        from: filter.from,
        to: filter.to,
        platformId: user.platformId,
        titleIds: filter.titleIds,
        staffIds: filter.staffIds,
        offset: 0,
        limit: 0,
        search: filter.search,
      },
      page,
      pageSize,
    );
  }

  // Thưởng KH mua Dịch vụ VIP lần đầu hoá đơn 2+
  @Get('first-vip-purchase-group')
  @Permissions([Permission.VIEW_FIRST_VIP_PURCHASE_GROUP_REPORT])
  @AuthClaims()
  async firstVipPurchaseGroup(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterVipPurchaseGroupDto,
    @Query() pagination: PaginationParamsDto,
  ) {
    const hasViewAllPermission = await this.viewAllStaffGuard.hasViewAllStaffPermission(user.id);

    if (!hasViewAllPermission || !filter.staffIds || filter.staffIds?.length === 0) {
      filter.staffIds = [user.id];
    }

    const { page, pageSize } = pagination;

    return this.reportsService.viewReportFirstVipPurchaseGroup(user.platformId, filter, page, pageSize);
  }

  @Get('sum-first-vip-purchase-group')
  @Permissions([Permission.VIEW_FIRST_VIP_PURCHASE_GROUP_REPORT])
  @AuthClaims()
  async sumFirstVipPurchaseGroup(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterVipPurchaseGroupDto,
  ) {
    const hasViewAllPermission = await this.viewAllStaffGuard.hasViewAllStaffPermission(user.id);

    if (!hasViewAllPermission || !filter.staffIds || filter.staffIds?.length === 0) {
      filter.staffIds = [user.id];
    }

    return this.reportsService.sumReportVipPurchaseGroup(user.platformId, REPORT_TYPES.REPORT_TYPE_3.code, filter);
  }

  // Thưởng KH mua Dịch vụ VIP lần 2 trở đi hoá đơn 2+
  @Get('repeat-vip-purchase-group')
  @Permissions([Permission.VIEW_REPEAT_VIP_PURCHASE_GROUP_REPORT])
  @AuthClaims()
  async repeatVipPurchaseGroup(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterVipPurchaseGroupDto,
    @Query() pagination: PaginationParamsDto,
  ) {
    const hasViewAllPermission = await this.viewAllStaffGuard.hasViewAllStaffPermission(user.id);

    if (!hasViewAllPermission || !filter.staffIds || filter.staffIds?.length === 0) {
      filter.staffIds = [user.id];
    }

    const { page, pageSize } = pagination;

    return this.reportsService.viewReportRepeatVipPurchaseGroup(user.platformId, filter, page, pageSize);
  }

  @Get('sum-repeat-vip-purchase-group')
  @Permissions([Permission.VIEW_REPEAT_VIP_PURCHASE_GROUP_REPORT])
  @AuthClaims()
  async sumRepeatVipPurchaseGroup(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterVipPurchaseGroupDto,
  ) {
    const hasViewAllPermission = await this.viewAllStaffGuard.hasViewAllStaffPermission(user.id);

    if (!hasViewAllPermission || !filter.staffIds || filter.staffIds?.length === 0) {
      filter.staffIds = [user.id];
    }

    return this.reportsService.sumReportVipPurchaseGroup(user.platformId, REPORT_TYPES.REPORT_TYPE_4.code, filter);
  }

  // Tổng tiền thưởng hoa hồng của DSTV, DSPT
  @Get('general-pharmacist')
  @Permissions([Permission.VIEW_GENERAL_PHARMACIST_REPORT])
  @AuthClaims()
  async generalPharmacist(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterGeneralPharmacistDto,
    @Query() pagination: PaginationParamsDto,
  ) {
    const hasViewAllPermission = await this.viewAllStaffGuard.hasViewAllStaffPermission(user.id);

    if (!hasViewAllPermission || !filter.staffIds || filter.staffIds?.length === 0) {
      filter.staffIds = [user.id];
    }

    const { page, pageSize } = pagination;
    return this.reportsService.viewReportGeneralPharmacist(user.platformId, filter, page, pageSize);
  }

  @Get('sum-general-pharmacist')
  @Permissions([Permission.VIEW_GENERAL_PHARMACIST_REPORT])
  @AuthClaims()
  async sumReportGeneralPharmacist(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterGeneralPharmacistDto,
  ) {
    const hasViewAllPermission = await this.viewAllStaffGuard.hasViewAllStaffPermission(user.id);

    if (!hasViewAllPermission || !filter.staffIds || filter.staffIds?.length === 0) {
      filter.staffIds = [user.id];
    }

    return this.reportsService.sumReportGeneralPharmacist(user.platformId, filter);
  }

  // Tổng tiền thưởng của Sale - CSKH
  @Get('general-sale')
  @Permissions([Permission.VIEW_GENERAL_SALE_REPORT])
  @AuthClaims()
  async generalSale(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterGeneralPharmacistDto,
    @Query() pagination: PaginationParamsDto,
  ) {
    const hasViewAllPermission = await this.viewAllStaffGuard.hasViewAllStaffPermission(user.id);

    if (!hasViewAllPermission || !filter.staffIds || filter.staffIds?.length === 0) {
      filter.staffIds = [user.id];
    }

    const { page, pageSize } = pagination;
    return this.reportsService.viewReportGeneralSale(user.platformId, filter, page, pageSize);
  }

  @Get('sum-general-sale')
  @Permissions([Permission.VIEW_GENERAL_SALE_REPORT])
  @AuthClaims()
  async sumReportGeneralSale(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterGeneralPharmacistDto,
  ) {
    const hasViewAllPermission = await this.viewAllStaffGuard.hasViewAllStaffPermission(user.id);

    if (!hasViewAllPermission || !filter.staffIds || filter.staffIds?.length === 0) {
      filter.staffIds = [user.id];
    }

    return this.reportsService.sumReportGeneralSale(user.platformId, filter);
  }

  // Chi tiết tiền thưởng hoa hồng bán hàng trực tiếp của Sale - CSKH
  @Get('commission-revenue-sale')
  @Permissions([Permission.VIEW_COMMISSION_REVENUE_SALE_REPORT])
  @AuthClaims()
  async reportCommissionRevenueSale(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterReportServiceCommissionRevenueConsultantDto,
    @Query() pagination: PaginationParamsDto,
  ) {
    const hasViewAllPermission = await this.viewAllStaffGuard.hasViewAllStaffPermission(user.id);

    if (!hasViewAllPermission || !filter.staffIds || filter.staffIds?.length === 0) {
      filter.staffIds = [user.id];
    }

    const { page, pageSize } = pagination;

    return this.reportsService.viewReportCommissionRevenueConsultant(
      user.platformId,
      REPORT_TYPES.DETAIL_COMMISSION_SALE.code,
      { ...filter, type: 'SALE' },
      page,
      pageSize,
    );
  }

  @Get('sum-commission-revenue-sale')
  @Permissions([Permission.VIEW_COMMISSION_REVENUE_SALE_REPORT])
  @AuthClaims()
  async sumReportCommissionRevenueSale(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterReportServiceCommissionRevenueConsultantDto,
  ) {
    const hasViewAllPermission = await this.viewAllStaffGuard.hasViewAllStaffPermission(user.id);

    if (!hasViewAllPermission || !filter.staffIds || filter.staffIds?.length === 0) {
      filter.staffIds = [user.id];
    }

    return this.reportsService.sumReportCommissionRevenueConsultant(
      user.platformId,
      REPORT_TYPES.DETAIL_COMMISSION_SALE.code,
      { ...filter, type: 'SALE' },
    );
  }

  // Chi tiết tiền thưởng hoa hồng bán hàng trực tiếp của DSTV/DSPT
  @Get('commission-revenue-nurse')
  @Permissions([Permission.VIEW_COMMISSION_REVENUE_NURSE_REPORT])
  @AuthClaims()
  async reportCommissionRevenueNurse(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterReportServiceCommissionRevenueConsultantDto,
    @Query() pagination: PaginationParamsDto,
  ) {
    const hasViewAllPermission = await this.viewAllStaffGuard.hasViewAllStaffPermission(user.id);

    if (!hasViewAllPermission || !filter.staffIds || filter.staffIds?.length === 0) {
      filter.staffIds = [user.id];
    }

    const { page, pageSize } = pagination;
    return this.reportsService.viewReportCommissionRevenueConsultant(
      user.platformId,
      REPORT_TYPES.DETAIL_COMMISSION_PHARMACIST.code,
      { ...filter, type: 'NURSE' },
      page,
      pageSize,
    );
  }

  @Get('sum-commission-revenue-nurse')
  @Permissions([Permission.VIEW_COMMISSION_REVENUE_NURSE_REPORT])
  @AuthClaims()
  async sumReportCommissionRevenueNurse(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterReportServiceCommissionRevenueConsultantDto,
  ) {
    const hasViewAllPermission = await this.viewAllStaffGuard.hasViewAllStaffPermission(user.id);

    if (!hasViewAllPermission || !filter.staffIds || filter.staffIds?.length === 0) {
      filter.staffIds = [user.id];
    }

    return this.reportsService.sumReportCommissionRevenueConsultant(
      user.platformId,
      REPORT_TYPES.DETAIL_COMMISSION_PHARMACIST.code,
      { ...filter, type: 'NURSE' },
    );
  }

  @Get('summary')
  @Permissions([Permission.VIEW_SUMMARY_REPORT])
  @AuthClaims()
  async reportSummary(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterReportSummaryDto,
  ) {
    return this.reportsService.viewReportSummary(user.platformId, filter);
  }

  @Get('branch-revenue-summary')
  @Permissions([Permission.VIEW_BRANCH_REVENUE_SUMMARY_REPORT])
  @AuthClaims()
  async reportBranchRevenueSummary(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterReportBranchRevenueSummaryDto,
  ) {
    return this.reportsService.viewReportBranchRevenueSummary(user.platformId, filter);
  }

  @Patch('clinic-usage/:id')
  @Permissions([Permission.UPDATE_REPORT_CLINIC_USAGE])
  @AuthClaims()
  async updateReportClinicUsage(
    @Param('id', ParseIntPipe) id: number,
    @Body() data: UpdateServiceUsageDto,
  ) {
    return this.reportsService.updateReportClinicUsage(id, data);
  }

  @Get('revenue-variation')
  @Permissions([Permission.VIEW_REVENUE_VARIATION_REPORT])
  @AuthClaims()
  async reportRevenueVariation(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterReportRevenueVariationDto,
  ) {
    return this.reportsService.viewReportRevenueVariation(user.platformId, filter);
  }

  @Get('my-reports')
  @AuthClaims()
  async getUserReports(
    @GetUser() user: GetUserDto,
    @Query('userId') userId?: string,
  ) {
    const parsedUserId = userId ? parseInt(userId, 10) : undefined;
    return this.reportsService.getReportsByUser(user.platformId, user.titleIds, parsedUserId);
  }

  @Get('customer-late-arrival')
  @Permissions([Permission.VIEW_CUSTOMER_LATE_ARRIVAL_REPORT])
  @AuthClaims()
  async reportCustomerLateArrival(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterCustomerLateArrivalDto,
    @Query() pagination: PaginationParamsDto,
  ) {
    const { page, pageSize } = pagination;
    return this.reportsService.viewReportCustomerLateArrival(user.platformId, filter, page, pageSize);
  }

  @Get('customer-late-arrival/:customerId')
  @Permissions([Permission.VIEW_CUSTOMER_LATE_ARRIVAL_REPORT])
  @AuthClaims()
  async reportCustomerLateArrivalByCustomerId(
    @GetUser() user: GetUserDto,
    @Param('customerId', ParseIntPipe) customerId: number,
  ) {
    return this.reportsService.reportCustomerLateArrivalByCustomerId(user.platformId, customerId);
  }

  @Get('attrition-reasons')
  @Permissions([Permission.VIEW_CUSTOMER_LATE_ARRIVAL_REPORT])
  @AuthClaims()
  async getAttritionReasons(
    @GetUser() user: GetUserDto,
  ) {
    return this.reportsService.getAttritionReasons(user.platformId);
  }

  @Get('attrition-bases')
  @Permissions([Permission.VIEW_CUSTOMER_LATE_ARRIVAL_REPORT])
  @AuthClaims()
  async getAttritionBases(
    @GetUser() user: GetUserDto,
  ) {
    return this.reportsService.getAttritionBases(user.platformId);
  }

  @Put('attrition-reasons/:customerId')
  @Permissions([Permission.UPDATE_CUSTOMER_ATTRITION_REASON])
  @AuthClaims()
  async updateAttritionReason(
    @GetUser() user: GetUserDto,
    @Param('customerId', ParseIntPipe) customerId: number,
    @Body() data: UpdateCustomerAttritionReasonDto,
  ) {
    return this.reportsService.updateAttritionReason(user.platformId, customerId, data);
  }

  @Put('attrition-bases/:customerId')
  @Permissions([Permission.UPDATE_CUSTOMER_ATTRITION_BASIS])
  @AuthClaims()
  async updateAttritionBasis(
    @GetUser() user: GetUserDto,
    @Param('customerId', ParseIntPipe) customerId: number,
    @Body() data: UpdateCustomerAttritionBasisDto,
  ) {
    return this.reportsService.updateAttritionBasis(user.platformId, customerId, data);
  }

  @Get('last-update/warehouse-inventory-report')
  @Permissions([Permission.GET_INVENTORY_REPORT])
  @AuthClaims()
  async lastUpdateWarehouseInventoryReport() {
    const cacheKey = this.getCacheKey('reportWarehouseInventory');
    const lastUpdateTime = await this.cacheManager.get<number>(cacheKey);

    console.log('lastUpdateTime', await this.cacheManager.get<any>('reportWarehouseInventory_lastUpdateTime'));
    console.log('new Date(lastUpdateTime)', new Date(lastUpdateTime));
    return {
      lastUpdate: lastUpdateTime ? new Date(lastUpdateTime) : null,
    };
  }

  @Post('update/warehouse-inventory-report')
  @Permissions([Permission.GET_INVENTORY_REPORT])
  @AuthClaims()
  async updateWarehouseInventoryReport() {
    const cacheKey = this.getCacheKey('reportWarehouseInventory');
    const lastUpdateTime = await this.cacheManager.get<number>(cacheKey);

    const now = Date.now();

    if (!lastUpdateTime || now - lastUpdateTime > COMMON_CONSTANT.ONE_MINUTE) {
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

    return true;
  }

  @Get('capacity')
  @Permissions([Permission.BFF_GET_SERVICE_CAPACITY_REPORT])
  @AuthClaims()
  async reportCapacity(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterReportCapacityDto,
  ) {
    return this.reportsService.reportCapacity(user.platformId, filter);
  }

  @Get('capacity-clinic')
  // @Permissions([Permission.BFF_GET_SERVICE_CAPACITY_CLINIC_REPORT])
  @AuthClaims()
  async reportCapacityClinic(
    @GetUser() user: GetUserDto,
    @Query() filter: FilterReportCapacityClinicDto,
  ) {
    const dateKey = moment(filter.date).format('YYYY-MM-DD');
    const cacheKey = `report:capacity-clinic:${user.platformId}:${filter.branchId}:${dateKey}`;

    const cachedData = await this.cacheManager.get<string>(cacheKey);
    if (cachedData) {
      return JSON.parse(cachedData);
    }

    const result = await this.reportsService.reportCapacityClinic(user.platformId, filter);

    await this.cacheManager.set(cacheKey, JSON.stringify(result), { ttl: 300 });

    return result;
  }
}
