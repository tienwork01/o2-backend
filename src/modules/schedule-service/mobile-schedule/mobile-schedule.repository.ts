import { sql } from 'kysely';
import { AppointmentStatusNames } from '@n-constants';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { jsonArrayFrom } from 'kysely/helpers/postgres';
import { CategoryType, Prisma } from '@prisma/client';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { FilterMobileAppointmentDto } from './dto/filter-mobile-appointment.dto';
import { FilterMobileAvailableStaffsDto } from './dto/filter-mobile-available-shifts.dto';

@Injectable()
export class MobileScheduleRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
  ) { }

  async findScheduleByUserIdAndDate(platformId: number, userId: number, date: Date) {
    const listSchedules = await this.prisma.scheduleServiceSchedule.findMany({
      where: {
        platformId,
        staffId: userId,
        date: {
          gte: date,
          lte: date,
        },
      },
      select: {
        id: true,
        date: true,
        staffId: true,
        categoryBranch: {
          select: {
            id: true,
            name: true,
          },
        },
        shift: {
          select: {
            id: true,
            start: true,
            end: true,
          },
        },
      },
    });

    return listSchedules;
  }

  async findScheduleByUserId(platformId: number, userId: number, fromDate: Date, toDate: Date) {
    const listSchedules = await this.prisma.scheduleServiceSchedule.groupBy({
      by: ['date'],
      where: {
        platformId,
        staffId: userId,
        date: {
          gte: fromDate,
          lte: toDate,
        },
      },
    });

    return listSchedules;
  }

  // APPOINTMENTS
  async findAppointmentsByCustomerId(platformId: number, customerId: number, filter: FilterMobileAppointmentDto) {
    const offset = (filter.page - 1) * filter.pageSize;
    const limit = filter.pageSize;

    return this.prisma.kysely
      .selectFrom('scheduleServiceAppointments as appointments')
      .leftJoin('scheduleServiceCategories as branches', 'branches.id', 'appointments.branchId')
      .leftJoin('scheduleServiceCategories as productServices', 'productServices.id', 'appointments.productServiceId')
      .leftJoin('scheduleServiceShifts as shifts', 'shifts.id', 'appointments.shiftId')
      .leftJoin('scheduleServiceAppointmentStatus as status', 'status.id', 'appointments.statusId')
      .select([
        'appointments.id',
        'appointments.date',
        'appointments.customerId',
        'shifts.id as shiftId',
        'shifts.start as shiftStart',
        'shifts.end as shiftEnd',
        'branches.id as branchId',
        'branches.name as branchName',
        'branches.address as branchAddress',
        'branches.metadata as branchMetadata',
        'productServices.id as productServiceId',
        'productServices.name as productServiceName',
        'status.id as statusId',
        'status.name as statusName',
      ])
      .select((eb) => [
        jsonArrayFrom(
          eb.selectFrom('scheduleServiceAppointmentParticipants as participants')
            .leftJoin('scheduleServiceCategories as titles', 'titles.id', 'participants.titleId')
            .select([
              'participants.id',
              'participants.staffId',
              'participants.staffName',
              'participants.staffPhone',
              'participants.staffAvatarUrl',
              'participants.titleId',
              'titles.name as titleName',
            ])
            .whereRef('participants.appointmentId', '=', 'appointments.id')
            .where('participants.isActive', '=', true),
        ).$notNull().as('participants'),
      ])
      .where('appointments.platformId', '=', platformId)
      .where('appointments.customerId', '=', customerId)
      .where('appointments.isActive', '=', true)
      .where('appointments.parentId', 'is', null)
      // .where('status.name', '!=', AppointmentStatusNames.CANCELED)
      .offset(offset)
      .limit(limit)
      .orderBy('appointments.id', 'desc')
      .execute();
  }

  async findUpcomingAppointmentsByCustomerId(platformId: number, customerId: number, filter: FilterMobileAppointmentDto) {
    const offset = (filter.page - 1) * filter.pageSize;
    const limit = filter.pageSize;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return this.prisma.kysely
      .selectFrom('scheduleServiceAppointments as appointments')
      .leftJoin('scheduleServiceCategories as branches', 'branches.id', 'appointments.branchId')
      .leftJoin('scheduleServiceCategories as productServices', 'productServices.id', 'appointments.productServiceId')
      .leftJoin('scheduleServiceShifts as shifts', 'shifts.id', 'appointments.shiftId')
      .leftJoin('scheduleServiceAppointmentStatus as status', 'status.id', 'appointments.statusId')
      .select([
        'appointments.id',
        'appointments.date',
        'appointments.customerId',
        'shifts.id as shiftId',
        'shifts.start as shiftStart',
        'shifts.end as shiftEnd',
        'branches.id as branchId',
        'branches.name as branchName',
        'branches.address as branchAddress',
        'branches.metadata as branchMetadata',
        'productServices.id as productServiceId',
        'productServices.name as productServiceName',
        'status.id as statusId',
        'status.name as statusName',
      ])
      .select((eb) => [
        jsonArrayFrom(
          eb.selectFrom('scheduleServiceAppointmentParticipants as participants')
            .leftJoin('scheduleServiceCategories as titles', 'titles.id', 'participants.titleId')
            .select([
              'participants.id',
              'participants.staffId',
              'participants.staffName',
              'participants.staffPhone',
              'participants.staffAvatarUrl',
              'participants.titleId',
              'titles.name as titleName',
            ])
            .whereRef('participants.appointmentId', '=', 'appointments.id')
            .where('participants.isActive', '=', true),
        ).$notNull().as('participants'),
      ])
      .where('appointments.platformId', '=', platformId)
      .where('appointments.customerId', '=', customerId)
      .where('appointments.isActive', '=', true)
      .where('appointments.parentId', 'is', null)
      .where('appointments.date', '>=', today)
      .where('status.name', '!=', AppointmentStatusNames.CANCELED)
      .offset(offset)
      .limit(limit)
      .orderBy('appointments.date', 'asc')
      .orderBy('shifts.start', 'asc')
      .execute();
  }

  async countAppointmentsEachShift(platformId: number, branchId: number, productServiceId: number, date: Date) {
    const countAppointments = await this.prisma.kysely
      .selectFrom('scheduleServiceAppointments as appointments')
      .leftJoin('scheduleServiceAppointmentStatus as status', 'status.id', 'appointments.statusId')
      .where('appointments.platformId', '=', platformId)
      .where('appointments.branchId', '=', branchId)
      .where('appointments.productServiceId', '=', productServiceId)
      .where('appointments.date', '=', date)
      .where('status.name', '!=', AppointmentStatusNames.CANCELED)
      .where('appointments.isActive', '=', true)
      .select([
        'appointments.shiftId',
        sql<number>`COUNT(DISTINCT appointments.customer_id)`.as('customerCount'),
      ])
      .groupBy('appointments.shiftId')
      .execute();

    return countAppointments;
  }

  async findAppointmentById(platformId: number, appointmentId: number) {
    return this.prisma.scheduleServiceAppointment.findFirst({
      where: { id: appointmentId, platformId },
      include: {
        categoryBranch: true,
        categoryProductService: true,
        shift: true,
        participants: {
          include: {
            title: true,
          },
        },
        status: true,
      },
    });
  }

  async createAppointment(
    platformId: number,
    appointment: Prisma.ScheduleServiceAppointmentUncheckedCreateWithoutParticipantsInput,
    participants: Prisma.ScheduleServiceAppointmentParticipantUncheckedCreateWithoutAppointmentInput[],
  ) {
    const result = await this.txHost.tx.scheduleServiceAppointment.create({
      data: {
        platformId,
        ...appointment,
        ...((participants && participants.length > 0) && { participants: { create: participants } }),
      },
    });

    return result;
  }

  async updateStatusAppointmentsByCustomerId(platformId: number, customerId: number, statusId: number) {
    return this.txHost.tx.scheduleServiceAppointment.updateMany({
      where: { platformId, customerId },
      data: { statusId },
    });
  }

  async updateAppointment(
    platformId: number,
    appointmentId: number,
    appointment: Prisma.ScheduleServiceAppointmentUncheckedUpdateWithoutParticipantsInput,
    participants?: Prisma.ScheduleServiceAppointmentParticipantUncheckedCreateWithoutAppointmentInput[],
  ) {
    return this.prisma.scheduleServiceAppointment.update({
      where: { id: appointmentId, platformId },
      data: {
        ...appointment,
        ...(participants !== undefined && {
          participants: {
            deleteMany: {},
            ...(participants.length > 0 && {
              createMany: {
                data: participants.map((participant) => ({
                  ...participant,
                })),
              },
            }),
          },
        }),
      },
    });
  }

  async getAppointmentStatusByName(platformId: number, name: string) {
    return this.prisma.scheduleServiceAppointmentStatus.findFirst({
      where: { platformId, name },
    });
  }

  async findAppointmentByIdAndCustomerId(platformId: number, appointmentId: number, customerId: number) {
    return this.prisma.scheduleServiceAppointment.findFirst({
      where: { id: appointmentId, platformId, customerId },
    });
  }

  async getAppointmentStatuses(platformId: number) {
    return this.prisma.scheduleServiceAppointmentStatus.findMany({
      where: { platformId },
    });
  }

  // WORK SHIFTS
  async findShifts(platformId: number) {
    const result = await this.prisma.scheduleServiceShift.findMany({
      where: {
        platformId,
      },
      orderBy: {
        start: 'asc',
      },
    });

    return result;
  }

  // WORK SCHEDULE
  async findShiftsWithAvailableScheduleStaffs(
    platformId: number,
    branchId: number,
    titleIds: number[],
    date: Date,
  ) {
    const scheduleStaffs = await this.prisma.kysely
      .selectFrom('scheduleServiceSchedules as schedules')
      .select([
        'schedules.shiftId',
        sql<number>`COUNT(DISTINCT schedules.title_id)`.as('titleCount'),
      ])
      .where('schedules.branchId', '=', branchId)
      .where('schedules.titleId', 'in', titleIds)
      .where('schedules.date', '=', date)
      .where('schedules.isBookable', '=', true)
      .where('schedules.platformId', '=', platformId)
      .where('schedules.isActive', '=', true)
      .groupBy('schedules.shiftId')
      .execute();

    return scheduleStaffs;
  }

  // WORK SLOT SETTINGS
  async findSlotSettingsByProductServiceId(platformId: number, branchId: number, productServiceId: number, date: Date) {
    const dayFromSunday = date.getDay();

    const slotSettings = await this.prisma.scheduleServiceSlotSetting.findMany({
      select: {
        id: true,
        shiftId: true,
        maxSlot: true,
      },
      where: {
        platformId,
        branchId,
        productServiceId,
        dayFromSunday,
      },
    });

    return slotSettings;
  }

  // SCHEDULED STAFFS
  async findScheduledStaffs(platformId: number, titleIds: number[], filter: FilterMobileAvailableStaffsDto, exceptStaffIds?: number[]) {
    const {
      branchId, date, shiftId, page, pageSize, search,
    } = filter;

    const offset = (page - 1) * pageSize;
    const limit = pageSize;

    // Query cơ bản để lấy tất cả staff có lịch làm việc
    const baseQuery = this.prisma.kysely
      .selectFrom('scheduleServiceSchedules as schedules')
      .select([
        'schedules.staffId',
        'schedules.username as staffName',
        'schedules.avatarUrl as staffAvatarUrl',
        'schedules.phone as staffPhone',
        'schedules.titleId',
        sql<boolean>`CASE 
          WHEN schedules.staff_id = ANY(${exceptStaffIds ?? []}) THEN true 
          ELSE false 
        END`.as('isExceptStaff'),
      ])
      .where('schedules.platformId', '=', platformId)
      .where('schedules.branchId', '=', branchId)
      .where('schedules.titleId', 'in', titleIds)
      .where('schedules.date', '=', date)
      .where('schedules.shiftId', '=', shiftId)
      .where('schedules.isBookable', '=', true)
      .where('schedules.isActive', '=', true)
      .$if(!!search, (qb) => qb.where('schedules.username', 'ilike', `%${search}%`));

    // Order by: isExceptStaff desc (để các staff trong exceptStaffIds lên đầu)
    // Sau đó order by staffId asc
    const listStaffs = await baseQuery
      .orderBy('isExceptStaff', 'desc')
      .orderBy('schedules.staffId', 'asc')
      .offset(offset)
      .limit(limit)
      .execute();

    return listStaffs;
  }

  // Schedule Setting logic
  async countAppointmentsGroupByStaffs(platformId: number, branchId: number, date: Date, shiftIds: number[], staffIds: number[]) {
    const result = await this.prisma.kysely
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
    return this.prisma.scheduleServiceSetting.findMany({
      where: { platformId, titleId: { in: titleIds } },
    });
  }

  async findEarliestShiftWithSlot(platformId: number, dayFromSunday: number, branchId: number) {
    const baseQuery = await this.prisma.kysely
      .selectFrom('scheduleServiceShifts as shift')
      .leftJoin('scheduleServiceSlotSettings as slotSetting', (join) =>
        join.onRef('slotSetting.shiftId', '=', 'shift.id')
          .on('slotSetting.branchId', '=', branchId)
          .on('slotSetting.isActive', '=', true)
          .on('slotSetting.dayFromSunday', '=', dayFromSunday))
      .leftJoin('scheduleServiceCategories as productService', 'productService.id', 'slotSetting.productServiceId')
      .select([
        'shift.id',
        'shift.start',
        'shift.end',
      ])
      .where('shift.platformId', '=', platformId)
      .where('shift.isActive', '=', true)
      .where('productService.isActive', '=', true)
      .where('slotSetting.maxSlot', '>', 0)
      .orderBy('shift.start', 'asc')
      .executeTakeFirst();

    return baseQuery;
  }

  async findWorkShiftById(platformId: number, id: number) {
    return this.prisma.scheduleServiceShift.findFirst({
      where: { platformId, id, isActive: true },
    });
  }

  async findProductServicesByPlatformId(platformId: number) {
    return this.prisma.scheduleServiceCategory.findMany({
      where: {
        platformId,
        categoryType: CategoryType.product_service,
        isActive: true,
        productServiceSetting: {
          isActive: true,
          isMobileAppEnabled: true,
        },
      },
      include: {
        productServiceSetting: {
          where: {
            isActive: true,
            isMobileAppEnabled: true,
          },
        },
      },
      orderBy: {
        name: 'asc',
      },
    });
  }

  async findTitleByIds(platformId: number, ids: number[]) {
    if (ids.length === 0) {
      return [];
    }

    return this.prisma.scheduleServiceCategory.findMany({
      where: {
        platformId,
        id: { in: ids },
        categoryType: CategoryType.title,
        isActive: true,
      },
    });
  }
}
