import { Injectable } from '@nestjs/common';
import moment from 'moment-timezone';

import { AppointmentStatusNames } from '@n-constants';
import { SortOrder } from '@n-constants/common.enum';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { allRecordsCondition } from '@n-utils';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { CategoryType, Prisma } from '@prisma/client';
import { sql } from 'kysely';
import { PrismaReportService } from '@n-database/prisma/prisma-report.service';
import { CheckAppointmentParams } from './dto/check-appointment.dto';
import { CreateParticipantWithAppointmentDto } from './dto/create-participant.dto';
import { FilterAppointmentDto, FilterAppointmentGroupByDateAndShiftIdDto } from './dto/filter-appointment.dto';
import type { GetUserDto } from '../../../dtos';

type FindOneType = {
  platformId: number,
  customerId: number,
  date: Date,
  shiftId: number
};

@Injectable()
export class AppointmentsRepository {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly prismaReplicaService: PrismaReportService,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
  ) { }

  async create(
    data: Prisma.ScheduleServiceAppointmentUncheckedCreateInput,
    participants: CreateParticipantWithAppointmentDto[],
  ) {
    const newAppointment = await this.txHost.tx.scheduleServiceAppointment.create({
      data: {
        platformId: data.platformId,
        customerId: data.customerId,
        customerPhone: data.customerPhone,
        customerName: data.customerName,
        customerAvatarUrl: data.customerAvatarUrl,
        date: data.date,
        shift: {
          connect: { id: data.shiftId },
        },
        status: {
          connect: { id: data.statusId },
        },
        categoryBranch: {
          connect: { id: data.branchId },
        },
        categoryProductService: {
          connect: { id: data.productServiceId },
        },
        participants: {
          createMany: {
            data: participants ?? [],
          },
        },
        ...(data.parentId && {
          parent: { connect: { id: data.parentId } },
        }),
        note: data.note,
        creatorId: data.creatorId,
        creatorName: data.creatorName,
        creatorPhone: data.creatorPhone,
        creatorAvatarUrl: data.creatorAvatarUrl,
        visitCount: data.visitCount,
        ...(data.visitType && { visitType: data.visitType }),
      },
    });

    return newAppointment;
  }

  async updateNumberCustomersByStaffIds(platformId: number, branchId: number, date: Date, shiftId: number, staffIds: number[], operation: 'increment' | 'decrement') {
    return this.txHost.tx.scheduleServiceSchedule.updateMany({
      data: { numberCustomers: operation === 'increment' ? { increment: 1 } : { decrement: 1 } },
      where: {
        platformId,
        branchId,
        date,
        shiftId,
        staffId: { in: staffIds },
      },
    });
  }

  async updateCountAppointmentByTitleIds(platformId: number, branchId: number, date: Date, shiftId: number, titleIds: number[], operation: 'increment' | 'decrement') {
    const findExistence = await this.txHost.tx.scheduleServiceAppointmentCountByTitle.findMany({
      where: {
        platformId,
        branchId,
        date,
        shiftId,
        titleId: {
          in: titleIds,
        },
      },
    });

    const newData = titleIds.filter((titleId) => !findExistence.some((item) => item.titleId === titleId));

    const updatedData = findExistence.map((item) => item.titleId);

    return this.txHost.withTransaction(async () => {
      await this.txHost.tx.scheduleServiceAppointmentCountByTitle.updateMany({
        where: {
          platformId,
          branchId,
          date,
          shiftId,
          titleId: {
            in: updatedData,
          },
        },
        data: {
          count: operation === 'increment' ? {
            increment: 1,
          } : {
            decrement: 1,
          },
        },
      });

      await this.txHost.tx.scheduleServiceAppointmentCountByTitle.createMany({
        data: newData.map((titleId) => ({
          platformId,
          branchId,
          date,
          shiftId,
          titleId,
          count: 1,
        })),
      });
    });
  }

  selectCondition(appointmentSettingTitles: number[]) {
    const selectCondition: Prisma.ScheduleServiceAppointmentSelect = {
      id: true,
      date: true,

      shift: true,

      customerId: true,
      customerName: true,
      customerPhone: true,
      customerAvatarUrl: true,
      appointmentIndex: true,

      categoryBranch: true,

      categoryProductService: true,

      participants: {
        where: { titleId: { in: appointmentSettingTitles }, isActive: true },
        include: {
          title: true,
        },
      },

      status: true,

      creatorId: true,
      creatorName: true,
      creatorPhone: true,
      creatorAvatarUrl: true,

      note: true,

      visitCount: true,
      arrivalTime: true,

      isActive: true,
      createdAt: true,
      updatedAt: true,
    };
    return selectCondition;
  }

  whereCondition(platformId: number, filter: FilterAppointmentDto) {
    const {
      search,
      from,
      to,
      shiftIds,
      branchIds,
      productServiceIds,
      participantIds,
      statusIds,
      creatorIds,
      customerId,
      date,
    } = filter;
    const whereCondition: Prisma.ScheduleServiceAppointmentWhereInput = {
      platformId,
      ...(date && { date }),
      ...(from && { date: { gte: from, ...(to && { lte: to }) } }),
      ...(shiftIds && { shiftId: { in: shiftIds } }),
      ...(branchIds && { branchId: { in: branchIds } }),
      ...(productServiceIds && { productServiceId: { in: productServiceIds } }),
      ...(participantIds && { participants: { some: { staffId: { in: participantIds }, isActive: true } } }),
      ...(statusIds && { statusId: { in: statusIds } }),
      ...(creatorIds && { creatorId: { in: creatorIds } }),
      ...(search && {
        OR: [
          { customerName: { contains: search, mode: 'insensitive' } },
          { customerPhone: { contains: search, mode: 'insensitive' } },
          ...(!Number.isNaN(Number(search)) ? [{ customerId: { equals: Number(search) } }] : []),
        ],
      }),
      ...(customerId && { customerId }),
      parentId: null,
    };
    return whereCondition;
  }

  orderCondition(filter: FilterAppointmentDto) {
    const { sortDirection = 'DESC', sortBy = 'createdAt' } = filter;

    if (sortBy === 'bookingDate') {
      const sortOrder = SortOrder[sortDirection.toUpperCase() ?? 'ASC'];
      const order: Prisma.ScheduleServiceAppointmentOrderByWithAggregationInput[] = [{
        date: sortOrder,
      }, { shiftId: sortOrder }];
      return order;
    }

    return {
      [sortBy]: SortOrder[sortDirection.toUpperCase()],
    } as Prisma.ScheduleServiceAppointmentOrderByWithAggregationInput;
  }

  whereConditionGroupByDateAndShiftIdAndByMe(platformId: number, filter: FilterAppointmentGroupByDateAndShiftIdDto, customerIds?: number[]) {
    const {
      search,
      shiftIds,
      branchIds,
      productServiceIds,
      participantIds,
      statusIds,
      creatorIds,
      date,
    } = filter;

    const whereCondition: Prisma.ScheduleServiceAppointmentWhereInput = {
      platformId,
      ...(date && { date }),
      ...(shiftIds && { shiftId: { in: shiftIds } }),
      ...(branchIds && { branchId: { in: branchIds } }),
      ...(productServiceIds && { productServiceId: { in: productServiceIds } }),
      ...(participantIds && { participants: { some: { staffId: { in: participantIds }, isActive: true } } }),
      ...(statusIds && { statusId: { in: statusIds } }),
      ...(creatorIds && { creatorId: { in: creatorIds } }),
      ...(search && {
        OR: [
          { customerName: { contains: search, mode: 'insensitive' } },
          { customerPhone: { contains: search, mode: 'insensitive' } },
          ...(!Number.isNaN(Number(search)) ? [{ customerId: { equals: Number(search) } }] : []),
        ],
      }),
      ...(typeof customerIds !== 'undefined' && { customerId: { in: customerIds } }),
      parentId: null,
    };
    return whereCondition;
  }

  async count(platformId: number, filter: FilterAppointmentDto) {
    return this.prismaService.scheduleServiceAppointment.count({
      where: this.whereCondition(platformId, filter),
    });
  }

  async findAll(platformId: number, appointmentSettingTitles: number[], filter: FilterAppointmentDto, isExport: boolean = false) {
    const {
      page,
      pageSize,
    } = filter;

    const skipCondition = page && pageSize ? (page - 1) * pageSize : undefined;
    const takeCondition = page && pageSize ? pageSize : undefined;

    const prisma = isExport ? this.prismaReplicaService : this.prismaService;
    return prisma.scheduleServiceAppointment.findMany({
      select: this.selectCondition(appointmentSettingTitles),
      where: this.whereCondition(platformId, filter),
      skip: skipCondition,
      take: takeCondition,
      orderBy: this.orderCondition(filter),
    });
  }

  async countGroupByDateAndShiftId(platformId: number, filter: FilterAppointmentGroupByDateAndShiftIdDto, customerIds?: number[]) {
    return this.prismaService.scheduleServiceAppointment.count({
      where: this.whereConditionGroupByDateAndShiftIdAndByMe(platformId, filter, customerIds),
    });
  }

  async findAllGroupByDateAndShiftId(platformId: number, appointmentSettingTitles: number[], filter: FilterAppointmentGroupByDateAndShiftIdDto, customerIds?: number[]) {
    const appointments = await this.prismaService.scheduleServiceAppointment.findMany({
      select: this.selectCondition(appointmentSettingTitles),
      where: this.whereConditionGroupByDateAndShiftIdAndByMe(platformId, filter, customerIds),
    });

    const productServices = await this.prismaService.scheduleServiceCategory.findMany({
      where: {
        platformId,
        categoryType: CategoryType.product_service,
        isActive: true,
      },
    });

    // get list shiftIds, productServiceIds from appointments
    const shiftIds = [...new Set(appointments.map((appointment) => appointment.shift.id))];
    const branchIds = [...new Set(appointments.map((appointment) => appointment.categoryBranch.id))];
    const productServiceIds = [...new Set(productServices.map((productService) => productService.id))];
    const slotSettings = await this.prismaService.scheduleServiceSlotSetting.findMany({
      where: {
        platformId,
        shiftId: { in: shiftIds },
        productServiceId: { in: productServiceIds },
        dayFromSunday: filter.date.getDay(),
        branchId: { in: branchIds },
      },
    });

    // Group and calculate statistics for each date-shiftId
    const groupedAppointmentsObj = appointments.reduce((acc, appointment) => {
      const dateString = appointment.date.toISOString().split('T')[0].replace(/-/g, ''); // 'YYYYMMDD'
      const shiftIdPadded = appointment.shift.id.toString().padStart(10, '0'); // Pad shift ID to two digits
      const key = `${dateString}-${shiftIdPadded}`;

      const slotSetting = slotSettings.find(
        (setting) =>
          setting.shiftId === appointment.shift.id &&
          setting.productServiceId === appointment.categoryProductService.id &&
          setting.branchId === appointment.categoryBranch.id,
      );

      if (!acc[key]) {
        acc[key] = {
          date: appointment.date,
          shiftId: appointment.shift.id,
          shiftStart: appointment.shift.start,
          shiftEnd: appointment.shift.end,
          totalAppointments: 0,
          totalAppointmentsEachProductService: productServices.map((productService) => {
            const ss = slotSettings.find(
              (setting) =>
                setting.shiftId === appointment.shift.id &&
                setting.productServiceId === productService.id &&
                setting.branchId === appointment.categoryBranch.id,
            );
            return {
              id: productService.id,
              name: productService.name,
              count: 0,
              maxSlot: ss?.maxSlot || 0,
              branchIds: [appointment.categoryBranch.id],
            };
          }),
          data: [],
        };
      }

      // Increment total appointments
      // Count appointments by product service if not canceled
      const productServiceId = appointment.categoryProductService.id;
      const productServiceName = appointment.categoryProductService.name;

      // Find existing product service in array
      const existingProductService = acc[key].totalAppointmentsEachProductService.find(
        (ps) => ps.id === productServiceId,
      );

      if (existingProductService) {
        if (appointment.status.name !== AppointmentStatusNames.CANCELED) {
          existingProductService.count += 1;
        }

        if (!existingProductService.branchIds.includes(appointment.categoryBranch.id)) {
          existingProductService.branchIds.push(appointment.categoryBranch.id);
          existingProductService.maxSlot += slotSetting?.maxSlot || 0;
        }
      } else {
        acc[key].totalAppointmentsEachProductService.push({
          id: productServiceId,
          name: productServiceName,
          count: appointment.status.name !== AppointmentStatusNames.CANCELED ? 1 : 0,
          maxSlot: slotSetting?.maxSlot || 0,
          branchIds: [appointment.categoryBranch.id],
        });
      }

      acc[key].totalAppointments += 1;

      // Add appointment to data array
      acc[key].data.push(appointment);

      return acc;
    }, {});

    // Convert object to array and sort by key
    const groupedAppointments = Object.keys(groupedAppointmentsObj)
      .sort()
      .map((key) => groupedAppointmentsObj[key]);

    return groupedAppointments;
  }

  async findWithAppointmentSettingTitlesById(id: number, appointmentSettingTitles?: number[]) {
    return this.prismaService.scheduleServiceAppointment.findUnique({
      ...(appointmentSettingTitles ? { select: this.selectCondition(appointmentSettingTitles) } : {}),
      where: { id },
    });
  }

  async findById(platformId: number, id: number, includedParticipants = false) {
    return this.prismaService.scheduleServiceAppointment.findUnique({
      where: { platformId, id },
      include: {
        participants: includedParticipants,
      },
    });
  }

  async findSubAppointmentsByAppointmentId(platformId: number, appointmentId: number) {
    return this.prismaService.scheduleServiceAppointment.findMany({
      where: { platformId, parentId: appointmentId },
    });
  }

  async findParentAppointment(params: FindOneType) {
    const {
      platformId, customerId,
      date, shiftId,
    } = params;

    return this.prismaService.scheduleServiceAppointment.findFirst({
      where: {
        platformId, customerId, date, shiftId, parentId: null,
      },
    });
  }

  async findUnique(params: FindOneType) {
    const {
      platformId, customerId,
      date, shiftId,
    } = params;

    return this.prismaService.scheduleServiceAppointment.findFirst({
      where: {
        platformId,
        customerId,
        date,
        shiftId,
      },
      orderBy: {
        createdAt: SortOrder.DESC,
      },
    });
  }

  async update(data: Prisma.ScheduleServiceAppointmentUncheckedUpdateWithoutParticipantsInput, participants: CreateParticipantWithAppointmentDto[]) {
    const updatedAppointment = await this.txHost.tx.scheduleServiceAppointment.update({
      where: { id: data.id as number },
      data: {
        platformId: data.platformId,
        ...(data.customerId && {
          customerId: data.customerId as number, customerPhone: data.customerPhone, customerName: data.customerName, customerAvatarUrl: data.customerAvatarUrl,
        }),
        ...(data.date && { date: data.date }),
        ...(data.shiftId && {
          shift: {
            connect: {
              id: data.shiftId as number,
            },
          },
        }),
        ...(data.statusId && {
          status: {
            connect: {
              id: data.statusId as number,
            },
          },
        }),
        ...(data.branchId && {
          categoryBranch: {
            connect: {
              id: data.branchId as number,
            },
          },
        }),
        ...(data.productServiceId && {
          categoryProductService: {
            connect: {
              id: data.productServiceId as number,
            },
          },
        }),
        note: data.note,
        creatorId: data.creatorId,
        creatorName: data.creatorName,
        creatorPhone: data.creatorPhone,
        creatorAvatarUrl: data.creatorAvatarUrl,
        ...(!!data.visitType && { visitType: data.visitType }),
      },
    });

    if (participants) {
      await this.txHost.tx.scheduleServiceAppointmentParticipant.updateMany({
        where: {
          appointmentId: updatedAppointment.id as number,
          // NOT: {
          //   titleId: { in: participants.map((participant) => participant.titleId) },
          // },
        },
        data: {
          isActive: false,
        },
      });

      await Promise.all(participants.map((participant) =>
        this.txHost.tx.scheduleServiceAppointmentParticipant.upsert({
          where: {
            platformId_appointmentId_titleId_staffId: {
              appointmentId: updatedAppointment.id as number,
              platformId: data.platformId as number,
              titleId: participant.titleId,
              staffId: participant.staffId,
            },
          },
          update: {
            isActive: true,
          },
          create: {
            appointmentId: updatedAppointment.id as number,
            platformId: data.platformId as number,
            titleId: participant.titleId,
            staffId: participant.staffId,
            staffName: participant.staffName,
            staffPhone: participant.staffPhone,
            staffAvatarUrl: participant.staffAvatarUrl,
          } as Prisma.ScheduleServiceAppointmentParticipantUncheckedCreateInput,
        })));
    }

    return updatedAppointment;
  }

  async cancel(data: Prisma.ScheduleServiceAppointmentUncheckedUpdateManyInput) {
    return this.prismaService.scheduleServiceAppointment.updateMany({
      where: {
        OR: [
          { id: data.id as number },
          { parentId: data.id as number },
        ],
      },
      data: {
        ...(data.statusId && {
          statusId: data.statusId as number,
        }),
      },
    });
  }

  async aggregationBranch(platformId: number, filter: FilterAppointmentDto) {
    const listBranches = await this.prismaService.scheduleServiceCategory.findMany({
      where: { platformId, categoryType: CategoryType.branch, ...allRecordsCondition },
      select: { id: true, name: true, color: true },
      orderBy: [
        { isActive: SortOrder.DESC },
        { id: SortOrder.ASC },
      ],
    });

    const summaryBranchByAppointment = await this.prismaService.scheduleServiceAppointment.groupBy({
      by: ['branchId'],
      _count: { id: true },
      where: this.whereCondition(platformId, filter),
    });

    const branchQuery = listBranches.map((branch) => {
      const branchId = branch.id;
      const branchCount = summaryBranchByAppointment.find((item) => item.branchId === branchId);
      return {
        branchId,
        count: branchCount?._count.id || 0,
        name: branch.name,
        color: branch.color,
      };
    });

    return branchQuery;
  }

  async aggregationProductService(platformId: number, filter: FilterAppointmentDto) {
    const listProductServices = await this.prismaService.scheduleServiceCategory.findMany({
      where: { platformId, categoryType: CategoryType.product_service, ...allRecordsCondition },
      select: { id: true, name: true, color: true },
      orderBy: [
        { isActive: SortOrder.DESC },
        { id: SortOrder.ASC },
      ],
    });

    const summaryProductServiceByAppointment = await this.prismaService.scheduleServiceAppointment.groupBy({
      by: ['productServiceId'],
      _count: { id: true },
      where: this.whereCondition(platformId, filter),
    });

    const productServiceQuery = listProductServices.map((productService) => {
      const productServiceId = productService.id;
      const branchCount = summaryProductServiceByAppointment.find((item) => item.productServiceId === productServiceId);
      return {
        productServiceId,
        count: branchCount?._count.id || 0,
        name: productService.name,
        color: productService.color,
      };
    });

    return productServiceQuery;
  }

  async aggregationStatus(platformId: number, filter: FilterAppointmentDto) {
    const statusQuery = await this.prismaService.scheduleServiceAppointmentStatus.findMany({
      where: { platformId },
      select: { id: true, name: true, color: true },
      orderBy: { id: SortOrder.ASC },
    });

    const summaryStatusByAppointment = await this.prismaService.scheduleServiceAppointment.groupBy({
      by: ['statusId'],
      _count: { id: true },
      where: this.whereCondition(platformId, filter),
    });

    const summaryStatus = statusQuery.map((status) => {
      const statusId = status.id;
      const statusCount = summaryStatusByAppointment.find((item) => item.statusId === statusId);
      return {
        statusId,
        count: statusCount?._count.id || 0,
        name: status.name,
        color: status.color,
      };
    });

    return summaryStatus;
  }

  async aggregationBranchByMe(platformId: number, filter: FilterAppointmentGroupByDateAndShiftIdDto, customerIds?: number[]) {
    const listBranches = await this.prismaService.scheduleServiceCategory.findMany({
      where: { platformId, categoryType: CategoryType.branch, ...allRecordsCondition },
      select: { id: true, name: true, color: true },
      orderBy: [
        { isActive: SortOrder.DESC },
        { id: SortOrder.ASC },
      ],
    });

    const summaryBranchByAppointment = await this.prismaService.scheduleServiceAppointment.groupBy({
      by: ['branchId'],
      _count: { id: true },
      where: this.whereConditionGroupByDateAndShiftIdAndByMe(platformId, filter, customerIds),
    });

    const branchQuery = listBranches.map((branch) => {
      const branchId = branch.id;
      const branchCount = summaryBranchByAppointment.find((item) => item.branchId === branchId);
      return {
        branchId,
        count: branchCount?._count.id || 0,
        name: branch.name,
        color: branch.color,
      };
    });

    return branchQuery;
  }

  async aggregationProductServiceByMe(platformId: number, filter: FilterAppointmentGroupByDateAndShiftIdDto, customerIds?: number[]) {
    const listProductServices = await this.prismaService.scheduleServiceCategory.findMany({
      where: { platformId, categoryType: CategoryType.product_service, ...allRecordsCondition },
      select: { id: true, name: true, color: true },
      orderBy: [
        { isActive: SortOrder.DESC },
        { id: SortOrder.ASC },
      ],
    });

    const summaryProductServiceByAppointment = await this.prismaService.scheduleServiceAppointment.groupBy({
      by: ['productServiceId'],
      _count: { id: true },
      where: this.whereConditionGroupByDateAndShiftIdAndByMe(platformId, filter, customerIds),
    });

    const productServiceQuery = listProductServices.map((productService) => {
      const productServiceId = productService.id;
      const productServiceCount = summaryProductServiceByAppointment.find((item) => item.productServiceId === productServiceId);
      return {
        productServiceId,
        count: productServiceCount?._count.id || 0,
        name: productService.name,
        color: productService.color,
      };
    });

    return productServiceQuery;
  }

  async aggregationStatusByMe(platformId: number, filter: FilterAppointmentGroupByDateAndShiftIdDto, customerIds?: number[]) {
    const statusQuery = await this.prismaService.scheduleServiceAppointmentStatus.findMany({
      where: { platformId, ...allRecordsCondition },
      select: { id: true, name: true, color: true },
      orderBy: [
        { isActive: SortOrder.DESC },
        { id: SortOrder.ASC },
      ],
    });

    const summaryStatusByAppointment = await this.prismaService.scheduleServiceAppointment.groupBy({
      by: ['statusId'],
      _count: { id: true },
      where: this.whereConditionGroupByDateAndShiftIdAndByMe(platformId, filter, customerIds),
    });

    const summaryStatus = statusQuery.map((status) => {
      const statusId = status.id;
      const statusCount = summaryStatusByAppointment.find((item) => item.statusId === statusId);
      return {
        statusId,
        count: statusCount?._count.id || 0,
        name: status.name,
        color: status.color,
      };
    });

    return summaryStatus;
  }

  async findByCustomerIdAndDate(platformId: number, customerId: number, datetime: Date) {
    return this.prismaService.scheduleServiceAppointment.findFirst({
      where: {
        platformId,
        customerId,
        status: {
          name: {
            in: [AppointmentStatusNames.NOT_ARRIVED, AppointmentStatusNames.LATE],
          },
        },
        isActive: true,
        date: datetime,
      },
      include: {
        shift: true,
        categoryBranch: true,
        categoryProductService: true,
        participants: {
          where: { isActive: true },
          include: { title: true },
        },
      },
      orderBy: [
        {
          date: SortOrder.ASC,
        },
        {
          shift: {
            start: SortOrder.ASC,
          },
        },
      ],
    });
  }

  async findByCustomerIdAndBranchIdInTheNext7Days(platformId: number, customerId: number, filter: CheckAppointmentParams) {
    const { branchId, datetime } = filter;
    // Round the hours down for prevDayDateTime
    const todayDateTime = moment(new Date(datetime)).tz(TIMEZONE_VN).clone().startOf('days')
      .toDate();
    // Round the hour up for nextSevenDaysDateTime
    const nextSevenDaysDateTime = moment(new Date(datetime)).tz(TIMEZONE_VN).clone().add(8, 'days')
      .startOf('days')
      .toDate();

    return this.prismaService.scheduleServiceAppointment.findMany({
      where: {
        platformId,
        customerId,
        branchId,
        status: {
          name: {
            in: [AppointmentStatusNames.NOT_ARRIVED, AppointmentStatusNames.LATE],
          },
        },
        isActive: true,
        date: {
          gte: todayDateTime,
          lt: nextSevenDaysDateTime,
        },
      },
      include: {
        shift: true,
        categoryBranch: true,
        categoryProductService: true,
        participants: {
          where: { isActive: true },
          include: { title: true },
        },
      },
      orderBy: [
        {
          date: SortOrder.DESC,
        },
        {
          createdAt: SortOrder.DESC,
        },
        {
          parentId: {
            sort: 'desc',
            nulls: 'first',
          },
        },
      ],
    });
  }

  async updateStatus(platformId: number, id: number, arrivalTime: string) {
    const status = await this.prismaService.scheduleServiceAppointmentStatus.findFirst({
      where: {
        platformId,
        name: AppointmentStatusNames.ARRIVED,
      },
    });

    await this.prismaService.scheduleServiceAppointment.updateMany({
      where: {
        platformId,
        OR: [
          { id },
          {
            parentId: id,
          },
        ],
        status: {
          name: {
            in: [AppointmentStatusNames.NOT_ARRIVED, AppointmentStatusNames.LATE],
          },
        },
      },
      data: {
        statusId: status.id,
        arrivalTime,
      },
    });

    return status;
  }

  async countAppointmentByBranchIdGroupByStatus(platformId: number, branchId: number) {
    return this.prismaService.kysely.selectFrom('scheduleServiceAppointments as appointments')
      .where('appointments.platformId', '=', platformId)
      .where('appointments.branchId', '=', branchId)
      .leftJoin('scheduleServiceCategories as branch', 'branch.id', 'appointments.branchId')
      .leftJoin('scheduleServiceAppointmentStatus as status', 'status.id', 'appointments.statusId')
      .select(({ ref, fn }) => [sql<string>`CONCAT('Chi nhánh ', ${ref('branch.name')} )`.as('branchName'), 'status.name as statusName', fn.sum<number>('appointments.id').as('appointmentCount')])
      .groupBy(['appointments.statusId', 'branch.name', 'status.name'])
      .execute();
  }

  async updateStatusAppointmentsByCustomerId(platformId: number, customerId: number, statusId: number) {
    return this.txHost.tx.scheduleServiceAppointment.updateMany({
      where: {
        platformId,
        customerId,
        status: {
          name: {
            in: [AppointmentStatusNames.NOT_ARRIVED],
          },
        },
      },
      data: { statusId },
    });
  }

  // Schedule Setting logic
  async countAppointmentsGroupByStaffs(platformId: number, branchId: number, date: Date, shiftIds: number[], staffIds: number[]) {
    const result = await this.prismaService.kysely
      .selectFrom('scheduleServiceAppointments as appointments')
      .leftJoin('scheduleServiceAppointmentStatus as status', 'status.id', 'appointments.statusId')
      .leftJoin('scheduleServiceAppointmentParticipants as participants', 'participants.appointmentId', 'appointments.id')
      .select([
        'participants.staffId',
        'participants.titleId',
        sql<number>`COUNT(DISTINCT appointments.customer_id)`.as('customerCount'),
      ])
      .where('appointments.platformId', '=', platformId)
      .where('appointments.branchId', '=', branchId)
      .where('appointments.date', '=', date)
      .where('appointments.shiftId', 'in', shiftIds)
      .where('status.name', '!=', AppointmentStatusNames.CANCELED)
      // .where('appointments.parentId', 'is', null)
      .where('appointments.isActive', '=', true)
      .where('participants.staffId', 'in', staffIds)
      .groupBy(['participants.staffId', 'participants.titleId'])
      .execute();

    return result;
  }

  async getScheduleSettingsByTitleIds(platformId: number, titleIds: number[]) {
    return this.prismaService.scheduleServiceSetting.findMany({
      where: { platformId, titleId: { in: titleIds } },
    });
  }

  async findAppointmentsByParentId(platformId: number, parentId: number) {
    return this.prismaService.scheduleServiceAppointment.findMany({
      where: { platformId, parentId },
    });
  }

  async markLate(platformId: number, id: number) {
    const status = await this.prismaService.scheduleServiceAppointmentStatus.findFirst({
      where: {
        platformId,
        name: AppointmentStatusNames.LATE,
      },
    });

    await this.prismaService.scheduleServiceAppointment.updateMany({
      where: {
        platformId,
        OR: [
          { id },
          {
            parentId: id,
          },
        ],
        arrivalTime: null,
      },
      data: {
        statusId: status.id,
        updatedAt: new Date(),
      },
    });

    return status;
  }

  async getAppointmentByCustomerId(platformId: number, customerId: number, date: Date, branchId: number) {
    return this.prismaReplicaService.scheduleServiceAppointment.findFirst({
      where: {
        platformId,
        customerId,
        date,
        branchId,
        status: {
          isNot: {
            name: AppointmentStatusNames.CANCELED,
          },
        },
      },
      orderBy: {
        createdAt: SortOrder.DESC,
      },
    });
  }

  async updateCreator(id: number, creator: GetUserDto) {
    return this.prismaService.scheduleServiceAppointment.update({
      where: {
        id,
      },
      data: {
        creatorId: creator.id,
        creatorName: creator.name,
        creatorPhone: creator.phone,
      },
    });
  }

  async markNotArrived(platformId: number, id: number) {
    const status = await this.prismaService.scheduleServiceAppointmentStatus.findFirst({
      where: {
        platformId,
        name: AppointmentStatusNames.NOT_ARRIVED,
      },
    });

    await this.prismaService.scheduleServiceAppointment.updateMany({
      where: {
        platformId,
        OR: [
          { id },
          {
            parentId: id,
          },
        ],
      },
      data: {
        statusId: status.id,
        arrivalTime: null,
      },
    });

    return status;
  }
}
