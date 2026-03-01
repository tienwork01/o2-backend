import { NEW_CUSTOMER_MAPPING, NEW_CUSTOMER_USED_VIP_SERVICE_MAPPING, NEW_REFER_CUSTOMER_MAPPING } from '@n-constants/mapping.constant';
import { mapKeys } from '@n-utils/map-key.util';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import moment from 'moment-timezone';
import { FilterUsedVIPServiceCustomerParams } from './dto/filter-customers-used-vip-service.dto';
import { FilterNewCustomersDto } from './dto/filter-new-customers.dto';
import { FilterNewReferCustomersDto } from './dto/filter-new-refer-customers.dto';
import { ReportsRepository } from './reports.repository';
import { FilterNewLeadsDto } from './dto/filter-new-leads.dto';

@Injectable()
export class CustomerReportsService {
  constructor(
    private readonly reportsRepository: ReportsRepository,
  ) { }

  private readonly timezone = 'Asia/Ho_Chi_Minh';

  async getListNewCustomers(platformId: number, filter: FilterNewCustomersDto, limit: number, offset: number) {
    const result = await this.reportsRepository.findNewCustomers(platformId, filter, limit, offset);

    const data = result.map((one) => {
      const formatted = {
        ...one,
        birth: one.birth ? this.formatDate(one.birth) : '',
        firstOrderAmount: Number(one.firstOrderAmount),
        studentDueDate: one.studentDueDate ? this.formatDate(one.studentDueDate) : '',
        createdAt: this.formatDate(one.createdAt),
        updatedAt: this.formatDate(one.updatedAt),
      };

      return mapKeys(formatted, NEW_CUSTOMER_MAPPING);
    });

    return data;
  }

  async getListNewLeads(platformId: number, filter: FilterNewLeadsDto, limit: number, offset: number) {
    const customers = await this.reportsRepository.findNewLeads(platformId, filter, limit, offset);

    const data = customers.map((customer) => {
      const formatted = {
        name: customer.name,
        phone: customer.phone,
        email: customer.email,
        contactChannel: customer.contactChannel,
        companySource: customer.companySource,
        group: customer.group,
        tier: customer.tier,
        assignedStaffs: customer.assignedStaffs,
        studentDueDate: customer.studentDueDate ? this.formatDate(customer.studentDueDate) : '',
        sex: customer.sex,
        birth: customer.birth ? this.formatDate(customer.birth) : '',
        visitCount: customer.visitCount,
        firstOrderAmount: customer.firstOrderAmount,
        accumulatedPoint: customer.accumulatedPoint,
        province: customer.province,
        district: customer.district,
        ward: customer.ward,
        address: customer.address,
        createdAt: this.formatDate(customer.createdAt),
        updatedAt: this.formatDate(customer.updatedAt),
      };

      return mapKeys(formatted, NEW_CUSTOMER_MAPPING);
    });

    return data;
  }

  async getListNewReferCustomers(platformId: number, filter: FilterNewReferCustomersDto, limit: number, offset: number) {
    const result = await this.reportsRepository.findNewReferCustomers(platformId, filter, limit, offset);

    return result.map((one) => mapKeys(one, NEW_REFER_CUSTOMER_MAPPING));
  }

  formatDate(date: Date): string {
    return moment(date).tz(this.timezone).format('DD/MM/YYYY');
  }

  async getListUsedVIPServiceCustomers(
    platformId: number,
    filter: FilterUsedVIPServiceCustomerParams,
    limit: number,
    offset: number,
  ): Promise<Prisma.ReportServiceUsedVIPServiceCreateManyInput[]> {
    const rawResults = await this.reportsRepository.getVIPServiceCustomers(platformId, filter, limit, offset);

    const formattedResults = rawResults.map((item) => ({
      ...item,
      // Format is date, not have time
      paymentDate: item.paymentDate ? this.formatDate(item.paymentDate) : null,
      nearestDate: item.nearestDate ? this.formatDate(item.nearestDate) : null,
      createdAt: item.createdAt ? this.formatDate(item.createdAt) : null,
      // appointmentDate: item.appointmentDate ? this.formatDate(item.appointmentDate) : null,
    }));

    return formattedResults.map((one) =>
      mapKeys(one, NEW_CUSTOMER_USED_VIP_SERVICE_MAPPING)) as Prisma.ReportServiceUsedVIPServiceCreateManyInput[];
  }
}
