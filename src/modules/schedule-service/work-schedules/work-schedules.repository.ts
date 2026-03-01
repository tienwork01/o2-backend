import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { sql } from 'kysely';

import { PrismaService } from '@n-database/prisma/prisma.service';
import { allRecordsCondition } from '@n-utils/common.util';
import { AppointmentStatusNames } from '@n-constants/common.constant';
import { UpdateWorkScheduleDto } from './dtos';
import { ProductServiceSettingsRepository } from '../product-service-settings/product-service-settings.repository';
import { WorkShiftsRepository } from '../work-shifts/work-shifts.repository';

type FindAllType = {
  platformId: number,
  from?: Date,
  to?: Date,
  branchIds?: number[],
  titleIds?: number[],
  staffIds?: number[],
};

type FindOneType = {
  platformId: number,
  branchId: number,
  staffId: number,
  titleId?: number,
  date: Date,
  shiftId: number
};

type FindShifts = {
  platformId: number,
  branchId: number,
  date: Date,
};

type FindAvailableShiftsByTitleIds = FindShifts & {
  titleIds: number[],
  shiftId?: number,
};

type FindAvailableShiftsByStaffIds = FindShifts & {
  staffIds: number[],
};

@Injectable()
export class WorkSchedulesRepository {
  constructor(
    private readonly prisma: PrismaService,
    private readonly productServiceSettingsRepository: ProductServiceSettingsRepository,
    private readonly workShiftRepository: WorkShiftsRepository,
  ) { }

  private readonly scheduleModel = this.prisma.scheduleServiceSchedule;

  async transaction(callback: (prisma: PrismaService) => Promise<any>) {
    return this.prisma.$transaction(callback);
  }

  create(createWorkScheduleData: Prisma.ScheduleServiceScheduleCreateInput) {
    return this.scheduleModel.create({
      data: createWorkScheduleData,
      include: {
        categoryTitle: true,
        categoryBranch: true,
        shift: true,
      },
    });
  }

  upsert(args: Prisma.ScheduleServiceScheduleUpsertArgs) {
    return this.scheduleModel.upsert(args);
  }

  findAll(params: FindAllType) {
    const {
      platformId, from, to, branchIds, titleIds, staffIds,
    } = params;
    const query: Prisma.ScheduleServiceScheduleFindManyArgs = {
      where: {
        platformId,
        shift: {
          is: {
            isActive: true,
          },
        },
      },
      include: {
        categoryTitle: true,
        categoryBranch: true,
        shift: true,
      },
    };

    if (branchIds?.length) {
      query.where.branchId = {
        in: branchIds,
      };
    }

    if (titleIds?.length) {
      query.where.titleId = {
        in: titleIds,
      };
    }

    if (staffIds?.length) {
      query.where.staffId = {
        in: staffIds,
      };
    }

    query.where.date = {
      ...(from ? { gte: from } : undefined),
      ...(to ? { lte: to } : undefined),
    };

    return this.scheduleModel.findMany(query);
  }

  update(id: number, updateDto: UpdateWorkScheduleDto) {
    return this.scheduleModel.update({
      where: {
        id,
      },
      data: updateDto,
      include: {
        categoryTitle: true,
        categoryBranch: true,
        shift: true,
      },
    });
  }

  updateMany(args: Prisma.ScheduleServiceScheduleUpdateManyArgs) {
    return this.scheduleModel.updateMany(args);
  }

  findOne(params: FindOneType) {
    const {
      platformId, branchId,
      staffId, titleId, date, shiftId,
    } = params;
    const whereCondition: Prisma.ScheduleServiceScheduleWhereInput = {
      platformId,
      branchId,
      staffId,
      date,
      shiftId,
      ...allRecordsCondition,
    };

    if (titleId) {
      whereCondition.titleId = titleId;
    }

    return this.scheduleModel.findFirst({
      where: whereCondition,
    });
  }

  async findAvailableShiftsByTitleIds(params: FindAvailableShiftsByTitleIds) {
    const {
      platformId, branchId, date, titleIds,
    } = params;

    const totalNumberOfCustomersPerShiftIdAndTitleIdQuery = this.prisma.kysely
      .selectFrom('scheduleServiceSchedules as schedules')
      .leftJoin('scheduleServiceShifts as shifts', 'schedules.shiftId', 'shifts.id')
      .leftJoin('scheduleServiceSettings as settings', 'schedules.titleId', 'settings.titleId')
      .select([
        'schedules.shiftId',
        'schedules.titleId',
        (qb) => qb.fn.sum('settings.maxNumberOfCustomers').as('total'),
      ])
      .where('schedules.platformId', '=', platformId)
      .where('schedules.branchId', '=', branchId)
      .where('schedules.date', '=', sql<Date>`(${date})::date`)
      .where((qb) => qb.or([
        qb.eb('schedules.date', '>', sql<Date>`CURRENT_DATE`),
        qb.and([
          qb.eb('schedules.date', '=', sql<Date>`CURRENT_DATE`),
          qb.eb(sql<Date>`shifts.end`, '>', sql<Date>`(CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Ho_Chi_Minh')::time`),
        ]),
      ]))
      .where('schedules.isBookable', '=', true)
      .where('schedules.titleId', 'in', titleIds)
      .groupBy(['schedules.shiftId', 'schedules.titleId']);

    const totalAppointmentsPerShiftIdAndTitleIdQuery = this.prisma.kysely
      .selectFrom('scheduleServiceAppointmentCountByTitles as countByTitles')
      .select([
        'countByTitles.shiftId',
        'countByTitles.titleId',
        'countByTitles.count',
      ])
      .where('countByTitles.platformId', '=', platformId)
      .where('countByTitles.branchId', '=', branchId)
      .where('countByTitles.date', '=', sql<Date>`(${date})::date`)
      .where('countByTitles.titleId', 'in', titleIds);

    const query = this.prisma.kysely
      .selectFrom(totalNumberOfCustomersPerShiftIdAndTitleIdQuery.as('sub1'))
      .leftJoin(totalAppointmentsPerShiftIdAndTitleIdQuery.as('sub2'), (join) => join
        .onRef('sub1.shiftId', '=', 'sub2.shiftId')
        .onRef('sub1.titleId', '=', 'sub2.titleId'))
      .select([
        'sub1.shiftId',
        'sub1.titleId',
        'sub1.total',
        'sub2.count',
      ])
      .execute();

    return query;
  }

  async findAvailableShiftsByStaffIds(params: FindAvailableShiftsByStaffIds) {
    const {
      platformId, branchId, date, staffIds,
    } = params;

    const query = this.prisma.kysely.selectFrom('scheduleServiceSchedules as schedules')
      .leftJoin('scheduleServiceShifts as shifts', 'schedules.shiftId', 'shifts.id')
      .leftJoin('scheduleServiceSettings as settings', 'schedules.titleId', 'settings.titleId')
      .select([
        'schedules.shiftId',
        'schedules.titleId',
        'schedules.numberCustomers as count',
        'settings.maxNumberOfCustomers as total',
      ])
      .where('schedules.platformId', '=', platformId)
      .where('schedules.branchId', '=', branchId)
      .where('schedules.date', '=', sql<Date>`(${date})::date`)
      .where((qb) => qb.or([
        qb.eb('schedules.date', '>', sql<Date>`CURRENT_DATE`),
        qb.and([
          qb.eb('schedules.date', '=', sql<Date>`CURRENT_DATE`),
          qb.eb(sql<Date>`shifts.end`, '>', sql<Date>`(CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Ho_Chi_Minh')::time`),
        ]),
      ]))
      .where('schedules.isBookable', '=', true)
      .where('schedules.staffId', 'in', staffIds)
      .execute();

    return query;
  }

  async findAvailableShiftsIfExistParticipants(params: FindAvailableShiftsByTitleIds) {
    const {
      platformId, branchId, date, titleIds,
    } = params;

    const query = this.prisma.kysely.selectFrom('scheduleServiceShifts as shifts')
      .select(['shifts.id as shiftId'])
      .where('shifts.isActive', '=', true)
      .where(({ eb, selectFrom }) => eb(
        'shifts.id',
        'in',
        selectFrom('scheduleServiceSchedules as schedules')
          .leftJoin('scheduleServiceSettings as settings', 'schedules.titleId', 'settings.titleId')
          .leftJoin('scheduleServiceAppointmentCountByTitles as appointmentCount', (join) => join
            .onRef('schedules.titleId', '=', 'appointmentCount.titleId')
            .onRef('schedules.shiftId', '=', 'appointmentCount.shiftId')
            .onRef('schedules.date', '=', 'appointmentCount.date')
            .onRef('schedules.branchId', '=', 'appointmentCount.branchId'))
          .select([
            'schedules.shiftId',
          ])
          .where('schedules.platformId', '=', platformId)
          .where('schedules.branchId', '=', branchId)
          .where('schedules.date', '=', sql<Date>`(${date})::date`)
          .where((qb) => qb.or([
            qb.eb('schedules.date', '>', sql<Date>`CURRENT_DATE`),
            qb.and([
              qb.eb('schedules.date', '=', sql<Date>`CURRENT_DATE`),
              qb.eb(sql<Date>`shifts.end`, '>', sql<Date>`(CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Ho_Chi_Minh')::time`),
            ]),
          ]))
          .where('schedules.isBookable', '=', true)
          .where('schedules.titleId', 'in', titleIds)
          .groupBy(['schedules.shiftId', 'schedules.titleId'])
          .having(
            sql`SUM(settings.max_number_of_customers)`,
            '=',
            sql`SUM(appointment_count.count)`,
          ),
      ))
      .execute();

    return query;
  }

  async findDuplicateSchedules(param: Prisma.ScheduleServiceScheduleWhereInput & { shiftIds: number[] }) {
    const {
      platformId, branchId, staffId, date, shiftIds,
    } = param;

    return this.prisma.scheduleServiceSchedule.findMany({
      where: {
        platformId,
        branchId: { not: branchId },
        staffId,
        date,
        shiftId: { in: shiftIds },
      },
      select: {
        id: true,
      },
    });
  }

  async isDuplicateScheduleOtherBranch(param: Prisma.ScheduleServiceScheduleWhereInput) {
    const {
      platformId, branchId, staffId, date, shiftId,
    } = param;

    const result = await this.prisma.scheduleServiceSchedule.findMany({
      where: {
        platformId,
        branchId: { not: branchId },
        staffId,
        date,
        shiftId,
      },
      select: {
        id: true,
      },
    });

    return !!result.length;
  }

  async getShiftCancelledAppointmentsAndMaxSlot(params: FindAvailableShiftsByTitleIds) {
    const {
      platformId, branchId, date, shiftId,
    } = params;

    const query = this.prisma.kysely
      .selectFrom('scheduleServiceAppointments as ssa')
      .leftJoin('scheduleServiceAppointmentStatus as status', 'ssa.statusId', 'status.id')
      .leftJoin('scheduleServiceSlotSettings', (join) =>
        join
          .onRef('scheduleServiceSlotSettings.shiftId', '=', 'ssa.shiftId')
          .on('scheduleServiceSlotSettings.branchId', '=', branchId)
          .on('scheduleServiceSlotSettings.dayFromSunday', '=', sql<number>`EXTRACT(DOW FROM ${date})`)
          .on('scheduleServiceSlotSettings.isActive', '=', true))
      .where('ssa.platformId', '=', platformId)
      .where('ssa.branchId', '=', branchId)
      .where('ssa.date', '=', sql<Date>`(${date})::date`)
      .where('ssa.isActive', '=', true)
      .where('ssa.shiftId', '=', shiftId)
      .where('status.name', '=', AppointmentStatusNames.CANCELED)
      .select([
        (eb) => eb.fn.count('ssa.id').as('totalAppointments'),
        sql<number>`COALESCE(schedule_service_slot_settings.max_slot, 0)`.as('maxSlot'),
      ])
      .executeTakeFirstOrThrow();

    return query;
  }
}
