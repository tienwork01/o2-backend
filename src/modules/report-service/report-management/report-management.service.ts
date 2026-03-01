import { Injectable } from '@nestjs/common';
import moment from 'moment-timezone';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { CategoryType } from '@prisma/client';
import { ManagementReportRepository } from './report-management.repository';
import { FilterReportCompanySourceDto, FilterReportContactChannelDto, FilterReportVipDto, type FilterReportContactChannelParams } from './dto/filter-report-management.dto';
import { CategoryRepository } from '../categories/category.repository';

const TEST_BRANCH = 'TEST Chi nhánh';
@Injectable()
export class ManagementReportService {
  constructor(
    private readonly managementReportRepository: ManagementReportRepository,
    private readonly categoryRepository: CategoryRepository,
  ) { }

  async viewReportContactChannel(platformId: number, filter: FilterReportContactChannelParams) {
    const today = moment();

    const fromDate = moment(filter.from);
    const toDate = moment(filter.to);

    const isToday = today.valueOf() >= fromDate.valueOf() && today.valueOf() <= toDate.valueOf();

    if (isToday) {
      const warehouses = await this.categoryRepository.getCategories(platformId, CategoryType.warehouse);
      const branches = await this.categoryRepository.getCategories(platformId, CategoryType.branch);

      const branchIds = branches.filter((b) => !(b.metadata as { isTesting: boolean }).isTesting)?.map((b) => b.id) || [];
      const warehouseIds = warehouses.filter((w) => !(w.metadata as { isTesting: boolean }).isTesting)?.map((w) => w.id) || [];

      const reportData = await this.managementReportRepository.reportContactChannelV2(
        platformId,
        {
          ...filter,
          branchIds,
          warehouseIds,
        },
      );

      const formatData = reportData.map((one) => ({
        contactChannelId: one.contactChannelId,
        contactChannelName: one.contactChannelName,
        leadsCount: one.leadsCount ? Number(one.leadsCount) : 0,
        invoiceCount: one.invoiceCount ? Number(one.invoiceCount) : 0,
        firstOrderRevenue: one.firstOrderRevenue ? Number(one.firstOrderRevenue) : 0,
        goWithOldCount: one.goWithOldCount || 0,
        goWithNewCount: one.goWithNewCount || 0,
        referredCustomerCount: one.referredCustomerCount || 0,
        visitCount: one.visitCount || 0,
      }));

      return formatData;
    }

    const report = await this.managementReportRepository.findContactChannel(platformId, filter);

    return report;
  }

  async viewReportCompanySource(platformId: number, filter: FilterReportCompanySourceDto) {
    const branches = await this.categoryRepository.getCategories(platformId, CategoryType.branch);

    const testBranchId = branches.find((branch) => branch.name === TEST_BRANCH)?.id;

    const today = moment().tz(TIMEZONE_VN);

    const fromDate = moment(filter.from).tz(TIMEZONE_VN);
    const toDate = moment(filter.to).tz(TIMEZONE_VN);

    filter.from = fromDate.toDate();
    filter.to = toDate.toDate();

    const isToday = today.valueOf() >= fromDate.valueOf() && today.valueOf() <= toDate.valueOf();

    if (isToday) {
      const reportData = await this.managementReportRepository.reportCompanySource(
        platformId,
        filter,
        testBranchId,
      );

      const formatData = reportData.map((one) => ({
        companySourceId: one.companySourceId,
        companySourceName: one.companySourceName,
        totalLeadsCount: one.leadsCount ? Number(one.leadsCount) : 0,
        totalInvoiceCount: one.invoiceCount ? Number(one.invoiceCount) : 0,
        totalFirstOrderRevenue: one.firstOrderRevenue ? Number(one.firstOrderRevenue) : 0,
      }));

      return formatData;
    }

    const report = await this.managementReportRepository.findCompanySource(platformId, filter);

    return report;
  }

  async viewReportVip(platformId: number, filter: FilterReportVipDto) {
    if (!filter?.branchIds?.length) {
      const branches = await this.categoryRepository.getCategories(platformId, CategoryType.branch);

      filter.branchIds = branches.filter((branch) => branch.name !== TEST_BRANCH).map((branch) => branch.id);
    }

    const today = moment().tz(TIMEZONE_VN);

    const fromDate = moment(filter.from).tz(TIMEZONE_VN);
    const toDate = moment(filter.to).tz(TIMEZONE_VN);

    filter.from = fromDate.toDate();
    filter.to = toDate.toDate();

    const isToday = today.valueOf() >= fromDate.valueOf() && today.valueOf() <= toDate.valueOf();

    if (isToday) {
      const vipDataToday = await this.managementReportRepository.calculateVipByToday(platformId, filter.branchIds);

      filter.to = moment().subtract(1, 'day').endOf('day').toDate();
      const reportData = await this.managementReportRepository.getReportVip(platformId, filter);

      const combinedMap = new Map();

      reportData.forEach((item) => {
        const key = `${item.branchId}-${item.vipTypeId}`;
        combinedMap.set(key, { ...item });
      });

      vipDataToday.forEach((item) => {
        const key = `${item.branchId}-${item.vipTypeId}`;
        if (combinedMap.has(key)) {
          combinedMap.get(key).count += item.count;
        } else {
          combinedMap.set(key, { ...item });
        }
      });

      return Array.from(combinedMap.values());
    }

    return this.managementReportRepository.getReportVip(platformId, filter);
  }
}
