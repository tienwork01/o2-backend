import { PrismaReportService } from '@n-database/prisma/prisma-report.service';
import { Injectable } from '@nestjs/common';
import { CategoryType, ServiceUsage } from '@prisma/client';
import { sql } from 'kysely';
import { makePaginationResponse, parseToISODate } from '@n-utils';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import moment from 'moment-timezone';
import { FilterReportNurseDto } from './dto/filter-report-nurse.dto';

@Injectable()
export class ReportNurseService {
  constructor(
    private readonly prismaService: PrismaReportService,
  ) { }

  onModuleInit() {
  }

  async findAll(platformId: number, filter: FilterReportNurseDto) {
    const nurseTitleIds = await this.prismaService.cateServiceCategory.findMany({
      where: {
        platformId,
        categoryType: CategoryType.title,
        metadata: {
          path: ['isNurse'],
          equals: true,
        },
      },
    });

    const today = new Date();
    // Get the start and end of the day in Vietnam timezone
    const fromVN = moment.tz(today, TIMEZONE_VN).startOf('day'); // Vietnam start of day
    const toVN = moment.tz(today, TIMEZONE_VN).endOf('day'); // Vietnam end of day

    // Convert these times to UTC
    const from = fromVN.clone().utc().format('YYYY-MM-DD HH:mm:ss'); // Convert to UTC
    const to = toVN.clone().utc().format('YYYY-MM-DD HH:mm:ss'); // Convert to UTC

    let staffs = await this.prismaService.kysely
      .selectFrom('authServiceUsers as u')
      .leftJoin('scheduleServiceSchedules as s', 's.staffId', 'u.id')
      .leftJoin('scheduleServiceShifts as sh', 'sh.id', 's.shiftId')
      .where('u.platformId', '=', platformId)
      .where('u.isActive', '=', true)
      .where('s.isActive', '=', true)
      .where('s.branchId', '=', filter.branchId)
      .where(sql<string>`CAST(s.date AS TEXT)`, '=', moment(fromVN).format('YYYY-MM-DD'))
      .where((eb1) =>
        eb1.and([
          eb1.exists(
            eb1.selectFrom('authServicesUsersCategories as uc')
              .whereRef('uc.userId', '=', 'u.id')
              .where('uc.categoryId', 'in', nurseTitleIds.map((nurseTitleId) => nurseTitleId.id)),
          ),
          eb1.exists(
            eb1.selectFrom('authServicesUsersCategories as uc')
              .whereRef('uc.userId', '=', 'u.id')
              .where('uc.categoryId', '=', filter.branchId),
          ),
        ]))
      .$if(!!filter.search, (eb1) => eb1.where((eb2) => eb2('u.name', 'ilike', `%${filter.search}%`)))
      .select(['u.id as staffId', 'u.code', 'u.phone', 'u.name', (eb) => eb.fn.min('sh.start').as('startTime'), (eb) => eb.fn.max('sh.end').as('endTime')])
      .groupBy(['u.id', 'u.code', 'u.phone', 'u.name'])
      .execute();

    if (staffs.length === 0) {
      return makePaginationResponse([], filter.page, filter.pageSize, 0);
    }

    const staffIds = staffs.map((staff) => staff.staffId);

    const visitsMovements = await this.prismaService.kysely
      .selectFrom('clinicServiceVisitMovements as vm')
      .leftJoin('clinicServiceVisits as v', 'v.id', 'vm.visitId')
      .where('vm.servedStaffId', 'in', staffIds)
      .where('v.isActive', '=', true)
      .where('vm.assignedStaffAt', '>=', parseToISODate(from))
      .where('vm.assignedStaffAt', '<=', parseToISODate(to))
      .orderBy('vm.assignedStaffAt', 'desc')
      .select(['vm.servedStaffId', 'vm.servedStaffName', 'vm.visitId', 'vm.createdAt', 'vm.updatedAt', 'vm.assignedStaffAt', 'v.customerId', 'v.customerName'])
      .execute();

    // Latest assigned to customer of staffs
    const latestServedCustomerMap = new Map<number, {
      customerId: number,
      customerName: string,
      visitId: number,
      assignedStaffAt: string,
    }>();

    visitsMovements.forEach((visitMovement) => {
      const {
        customerId, servedStaffId, visitId, assignedStaffAt, customerName,
      } = visitMovement;

      const latestServedAt = latestServedCustomerMap.get(servedStaffId)?.assignedStaffAt || new Date(0);
      if (assignedStaffAt && assignedStaffAt > latestServedAt) {
        latestServedCustomerMap.set(servedStaffId, {
          customerId,
          customerName,
          visitId,
          assignedStaffAt: assignedStaffAt.toISOString(),
        });
      }
    });

    staffs = await Promise.all(staffs.map(async (staff) => {
      const lastServedCustomer = latestServedCustomerMap.get(staff.staffId);

      if (lastServedCustomer) {
        const { customerId } = lastServedCustomer;

        const todoServices = await this.prismaService.kysely
          .selectFrom('clinicServiceServiceWallets as sw')
          .where('sw.isActive', '=', true)
          .where('sw.isDeleted', '<>', true)
          .where('sw.customerId', '=', customerId)
          .where((eb1) => eb1.or([
            eb1.and([
              eb1('createdAt', '>=', parseToISODate(from)),
              eb1('createdAt', '<=', parseToISODate(to)),
            ]),
            eb1('isUsable', '=', true),
          ]))
          .where('sw.availableQuantity', '>', 0)
          .select(['sw.id', 'sw.productName'])
          .execute();

        return {
          ...staff,
          todoServices: [...todoServices],
        };
      }

      return {
        ...staff,
        todoServices: [],
      };
    }));

    const serviceUsages = await this.prismaService.kysely
      .selectFrom('clinicServiceServiceUsages as su')
      .where('su.createdById', 'in', staffIds)
      .where('su.isActive', '=', true)
      .where('su.createdAt', '>=', parseToISODate(from))
      .where('su.createdAt', '<=', parseToISODate(to))
      .where(sql<string>`CAST(su.status AS TEXT)`, 'in', [ServiceUsage.DONE, ServiceUsage.DOING])
      .selectAll()
      .execute();

    let products = [];
    if (serviceUsages.map((su) => su.productId).length > 0) {
      products = await this.prismaService.kysely
        .selectFrom('clinicServiceServiceWallets as sw')
        .leftJoin('productServiceProducts as psp', 'psp.id', 'sw.productId')
        .where('sw.isActive', '=', true)
        .where('sw.isDeleted', '<>', true)
        .where('sw.id', 'in', serviceUsages.map((su) => su.productId))
        .select(['sw.id as serviceWalletId', 'psp.id as productId', 'psp.name', 'psp.averageCompletionTime'])
        .execute();
    }

    const customerCountServiceMap = new Map<number, number>();
    const mapAverageCompletionTime = new Map<number, number>();

    const checkServiceMap = new Map<string, boolean>();
    serviceUsages.forEach((serviceUsage) => {
      const { visitId, createdById, status } = serviceUsage;
      if (status === ServiceUsage.DOING) {
        return;
      }
      if (checkServiceMap.get(JSON.stringify({ staffId: createdById, visitId }))) {
        return;
      }

      checkServiceMap.set(JSON.stringify({ staffId: createdById, visitId }), true);

      const count = customerCountServiceMap.get(createdById) || 0;
      customerCountServiceMap.set(createdById, count + 1);
    });
    // Count served customer of staffs
    serviceUsages.forEach((serviceUsage) => {
      const { productId: serviceWalletId, createdById } = serviceUsage;

      const product = products.find((p) => p.serviceWalletId === serviceWalletId);

      const { averageCompletionTime } = product;

      const count = mapAverageCompletionTime.get(createdById) || 0;
      mapAverageCompletionTime.set(createdById, count + averageCompletionTime);
    });

    interface Staff {
      totalAverageCompletedTime: number;
      servedCustomerCount: number;
      latestServedCustomer: {
        customerId: number;
        customerName: string;
        visitId: number;
        assignedStaffAt: string;
      } | null;
      shift: {
        startTime: string;
        endTime: string;
      } | null;
      staffId: number;
      name: string;
      code: string;
      phone: string;
    }

    // Mapping results
    const results: Staff[] = staffs.map((staff) => {
      const latestServedCustomer = latestServedCustomerMap.get(staff.staffId) || null;

      return {
        ...staff,
        servedCustomerCount: customerCountServiceMap.get(staff.staffId) || 0,
        latestServedCustomer,
        shift: {
          startTime: staff.startTime?.toISOString().slice(11, 16),
          endTime: staff.endTime?.toISOString().slice(11, 16),
        },
        totalAverageCompletedTime: Number((mapAverageCompletionTime.get(staff.staffId) || 0).toFixed(2)),
      };
    });

    if (filter.sortBy === 'staffName') {
      results.sort((a, b) => (filter.sortDirection === 'asc' ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name)));
    }

    if (filter.sortBy === 'customerCount') {
      results.sort((a, b) => (filter.sortDirection === 'asc' ? a.servedCustomerCount - b.servedCustomerCount : b.servedCustomerCount - a.servedCustomerCount));
    }

    if (filter.sortBy === 'averageTime') {
      results.sort((a, b) => (filter.sortDirection === 'asc' ? a.totalAverageCompletedTime - b.totalAverageCompletedTime : b.totalAverageCompletedTime - a.totalAverageCompletedTime));
    }

    if (filter.sortBy === 'lastAssignCustomer') {
      results.sort((a, b) => {
        if (!a.latestServedCustomer?.assignedStaffAt && !b.latestServedCustomer?.assignedStaffAt) return 0;
        if (!a.latestServedCustomer?.assignedStaffAt) return filter.sortDirection === 'asc' ? -1 : 1;
        if (!b.latestServedCustomer?.assignedStaffAt) return filter.sortDirection === 'asc' ? 1 : -1;

        return filter.sortDirection === 'asc'
          ? a.latestServedCustomer.assignedStaffAt.localeCompare(b.latestServedCustomer.assignedStaffAt)
          : b.latestServedCustomer.assignedStaffAt.localeCompare(a.latestServedCustomer.assignedStaffAt);
      });
    }

    if (filter.sortBy === 'shift') {
      results.sort((a, b) => {
        // compare shift start time
        if (!a.shift?.startTime && !b.shift?.startTime) return 0;
        if (!a.shift?.startTime) return filter.sortDirection === 'asc' ? -1 : 1;
        if (!b.shift?.startTime) return filter.sortDirection === 'asc' ? 1 : -1;

        const startTimeComparison = filter.sortDirection === 'asc'
          ? a.shift.startTime.localeCompare(b.shift.startTime)
          : b.shift.startTime.localeCompare(a.shift.startTime);

        if (startTimeComparison !== 0) return startTimeComparison;

        // If start times are equal, compare end times
        if (!a.shift?.endTime && !b.shift?.endTime) return 0;
        if (!a.shift?.endTime) return filter.sortDirection === 'asc' ? -1 : 1;
        if (!b.shift?.endTime) return filter.sortDirection === 'asc' ? 1 : -1;

        return filter.sortDirection === 'asc'
          ? a.shift.endTime.localeCompare(b.shift.endTime)
          : b.shift.endTime.localeCompare(a.shift.endTime);
      });
    }

    if (!filter.sortBy) {
      results.sort((a, b) => {
        if (!a.latestServedCustomer?.assignedStaffAt && !b.latestServedCustomer?.assignedStaffAt) return 0;
        if (!a.latestServedCustomer?.assignedStaffAt) return 1;
        if (!b.latestServedCustomer?.assignedStaffAt) return -1;

        return a.latestServedCustomer.assignedStaffAt.localeCompare(b.latestServedCustomer.assignedStaffAt);
      });
    }

    return makePaginationResponse(results.slice((filter.page - 1) * filter.pageSize, filter.page * filter.pageSize), filter.page, filter.pageSize, results.length);
  }
}
