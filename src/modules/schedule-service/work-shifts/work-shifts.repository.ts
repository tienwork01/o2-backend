import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { Prisma, ScheduleServiceShift } from '@prisma/client';
import { SortOrder, Errors } from '@n-constants';
import { allRecordsCondition } from '@n-utils';
import { BaseException } from '@n-exceptions';
import { sql } from 'kysely';
import { FilterWorkShiftAvailabilityDto } from './dtos/filter-work-shift-availability.dto';

@Injectable()
export class WorkShiftsRepository {
  constructor(
    private readonly prismaService: PrismaService,
  ) { }

  async getListWorkShifts(platformId: number, offset?: number, limit?: number, isActive?: boolean[]): Promise<ScheduleServiceShift[]> {
    const conditionActive = isActive ? {
      OR: isActive.map((item) => ({
        isActive: item,
      })),
    } : {
      ...allRecordsCondition,
    };

    const query: Prisma.ScheduleServiceShiftFindManyArgs = {
      where: {
        AND: [
          { platformId },
          conditionActive,
        ],
      },
      orderBy: [
        {
          isActive: SortOrder.DESC,
        },
        {
          start: SortOrder.ASC,
        },
      ],
    };

    if (limit) {
      query.take = limit;
    }

    if (offset) {
      query.skip = offset;
    }

    return this.prismaService.scheduleServiceShift.findMany(query);
  }

  async create(data: Prisma.ScheduleServiceShiftCreateInput): Promise<ScheduleServiceShift> {
    const existedSchedule = await this.prismaService.scheduleServiceShift.findFirst({
      where: {
        platformId: data.platformId,
        start: data.start,
        end: data.end,
        ...allRecordsCondition,
      },
    });

    if (existedSchedule) {
      throw new BaseException(
        Errors.WORK_SHIFT.OVERLAP_TIME,
      );
    }

    return this.prismaService.scheduleServiceShift.create({
      data: {
        platformId: data.platformId,
        start: data.start,
        end: data.end,
      },
    });
  }

  async update(
    platformId: number,
    id: number,
    workShiftUpdateInput: Prisma.ScheduleServiceShiftUpdateInput,
  ): Promise<ScheduleServiceShift> {
    return this.prismaService.scheduleServiceShift.update({
      where: {
        id,
        platformId,
      },
      data: workShiftUpdateInput,
    });
  }

  async countOverlapWorkShiftTime(platformId: number, start: Date, end: Date): Promise<number> {
    const workShifts = await this.prismaService.scheduleServiceShift.count({
      where: {
        platformId,
        OR: [
          {
            start: { lte: start },
            end: { gt: start },
          },
          {
            start: { lt: end },
            end: { gte: end },
          },
          {
            start: { gte: start },
            end: { lte: end },
          },
        ],
      },
    });

    return workShifts;
  }

  async findOne(id: number): Promise<ScheduleServiceShift | null> {
    return this.prismaService.scheduleServiceShift.findFirst({
      where: {
        id,
        AND: [
          allRecordsCondition,
        ],
      },
    });
  }

  async findById(platformId: number, shiftId: number) {
    return this.prismaService.scheduleServiceShift.findFirst({
      where: {
        platformId,
        id: shiftId,
      },
    });
  }

  async count(platformId: number, isActive: boolean[]): Promise<number> {
    const conditionActive = isActive ? {
      OR: isActive.map((item) => ({
        isActive: item,
      })),
    } : {
      ...allRecordsCondition,
    };

    const query: Prisma.ScheduleServiceShiftCountArgs = {
      where: {
        AND: [
          { platformId },
          conditionActive,
        ],
      },
    };

    return this.prismaService.scheduleServiceShift.count(query);
  }

  async checkShiftExistence(platformId: number, ids: number[]) {
    const checkShiftsExistence = await this.prismaService.scheduleServiceShift.findMany({
      select: {
        id: true,
      },
      where: {
        id: { in: ids },
        platformId,
      },
    });

    return checkShiftsExistence.length === ids.length;
  }

  async getAvailabilityWorkShifts(platformId: number, dayFromSunday: number, filter: FilterWorkShiftAvailabilityDto, excludeSubAppointment: boolean = true) {
    const STATUS_APPOINTMENT_CANCELLED = 3;
    const hasStaffIds = filter?.staffIds?.length > 0;
    const staffIdCondition = hasStaffIds
      ? sql`array[${sql.join(filter.staffIds)}]`
      : sql`array[]::int[]`;

    const baseQuery = this.prismaService.kysely
      .selectFrom('scheduleServiceShifts as shift')
      .leftJoin('scheduleServiceSlotSettings as slotSetting', (join) =>
        join.onRef('slotSetting.shiftId', '=', 'shift.id')
          .on('slotSetting.productServiceId', '=', filter.productServiceId)
          .on('slotSetting.branchId', '=', filter.branchId)
          .on('slotSetting.isActive', '=', true)
          .on('slotSetting.dayFromSunday', '=', dayFromSunday))
      .leftJoin('scheduleServiceAppointments as appointment', (join) =>
        join.onRef('appointment.shiftId', '=', 'shift.id')
          .on(sql`DATE(appointment.date) = DATE(${filter.date})`)
          .on('appointment.isActive', '=', true)
          .on('appointment.statusId', '!=', STATUS_APPOINTMENT_CANCELLED)
          .on('appointment.branchId', '=', filter.branchId)
          .on('appointment.productServiceId', '=', filter.productServiceId)
          .on(excludeSubAppointment ? 'appointment.parentId' : sql`1`, excludeSubAppointment ? sql`is` : sql`=`, excludeSubAppointment ? sql`null` : sql`1`));

    // const maxSlotQuery = sql<number>`
    //   CASE
    //         WHEN array_length(${staffIdCondition}, 1) > 0
    // AND COUNT(DISTINCT appointment.id) < COALESCE(slot_setting.max_slot, 0) THEN (
    //       SELECT MIN(ss.max_number_of_customers)
    //       FROM schedule_service_settings ss
    //       JOIN schedule_service_appointment_participants ap
    //         ON ss.title_id = ap.title_id
    //       WHERE ap.staff_id = ANY(${staffIdCondition})
    //         AND ap.is_active = true
    //         AND ss.is_active = true
    //     )
    //     ELSE COALESCE(slot_setting.max_slot, 0)
    //   END
    // `;

    const maxSlotQuery = sql<number>`
    CASE
      WHEN ${!hasStaffIds} THEN COALESCE(slot_setting.max_slot, 0)
      WHEN (
        SELECT COUNT(DISTINCT staff_id)
          FROM schedule_service_schedules ss
          WHERE ss.shift_id = shift.id 
            AND ss.staff_id = ANY(${staffIdCondition})
            AND ss.is_active = true
            AND ss.is_bookable = true
            AND DATE(ss.date) = DATE(${filter.date})
        ) = ${filter?.staffIds?.length} THEN COALESCE(slot_setting.max_slot, 0)
      ELSE 0
    END
  `;

    // const currentSlotQuery = sql<number>`
    //   CASE
    //    WHEN array_length(${staffIdCondition}, 1) > 0
    // AND COUNT(DISTINCT appointment.id) < COALESCE(slot_setting.max_slot, 0) THEN (
    //       SELECT COUNT(DISTINCT ap.id)
    //       FROM schedule_service_appointment_participants ap
    //       JOIN schedule_service_appointments a
    //         ON a.id = ap.appointment_id
    //       WHERE ap.staff_id = ANY(${staffIdCondition})
    //         AND ap.is_active = true
    //         AND a.shift_id = shift.id
    //         AND a.is_active = true
    //         AND a.status_id != ${STATUS_APPOINTMENT_CANCELLED}
    //         AND DATE(a.date) = DATE(${filter.date})
    //     )
    //     ELSE COUNT(DISTINCT appointment.id)
    //   END
    // `;

    const currentSlotQuery = sql<number>`
      CASE
      WHEN ${!hasStaffIds} THEN COUNT(DISTINCT appointment.id)
      WHEN (
        SELECT COUNT(DISTINCT staff_id)
          FROM schedule_service_schedules ss
          WHERE ss.shift_id = shift.id 
            AND ss.staff_id = ANY(${staffIdCondition})
            AND ss.is_active = true
            AND ss.is_bookable = true
            AND DATE(ss.date) = DATE(${filter.date})
        ) = ${filter?.staffIds?.length} THEN COUNT(DISTINCT appointment.id)
      ELSE 0
    END
  `;

    return baseQuery
      .select([
        'shift.id',
        'shift.start',
        'shift.end',
        'shift.isActive',
        'shift.createdAt',
        'shift.updatedAt',
        maxSlotQuery.as('maxSlot'),
        currentSlotQuery.as('currentSlot'),
      ])
      .where('shift.platformId', '=', platformId)
      .where('shift.isActive', '=', true)
      .groupBy([
        'shift.id',
        'shift.start',
        'shift.end',
        'slotSetting.maxSlot',
      ])
      .execute();
  }

  async findActiveWorkShifts(platformId: number) {
    return this.prismaService.scheduleServiceShift.findMany({
      where: { platformId, isActive: true },
    });
  }

  async findWorkShiftById(platformId: number, id: number) {
    return this.prismaService.scheduleServiceShift.findFirst({
      where: { platformId, id, isActive: true },
    });
  }
}
