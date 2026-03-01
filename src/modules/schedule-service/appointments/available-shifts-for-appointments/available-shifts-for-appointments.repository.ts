import { Injectable } from '@nestjs/common';

import { PrismaReplicaService } from '@n-database/prisma/prisma-replica.service';
import { sql } from 'kysely';
import { AppointmentStatusNames } from '@n-constants';
import {
  FilterAvailableShiftsForAppointmentsDto,
  FilterAvailableShiftsForAppointmentsWithScheduledStaffsDto,
  FilterAvailableShiftsForAppointmentsWithScheduleSettingsDto,
} from './dto/filter-work-shift-availability.dto';
import { FilterAvailableStaffsRepositoryDto } from './dto/filter-available-staffs.dto';

@Injectable()
export class AvailableShiftsForAppointmentsRepository {
  constructor(
    private readonly prismaReplicaService: PrismaReplicaService,
  ) { }

  async findShiftsWithSlotSettings(platformId: number, dayFromSunday: number, filter: FilterAvailableShiftsForAppointmentsDto) {
    const {
      branchId, productServiceId, date,
    } = filter;

    const appointmentCancelStatus = await this.prismaReplicaService.scheduleServiceAppointmentStatus.findFirst({
      where: {
        name: AppointmentStatusNames.CANCELED,
      },
    });

    const baseQuery = await this.prismaReplicaService.kysely
      .selectFrom('scheduleServiceShifts as shift')
      .leftJoin('scheduleServiceSlotSettings as slotSetting', (join) =>
        join.onRef('slotSetting.shiftId', '=', 'shift.id')
          .on('slotSetting.productServiceId', '=', productServiceId)
          .on('slotSetting.branchId', '=', branchId)
          .on('slotSetting.isActive', '=', true)
          .on('slotSetting.dayFromSunday', '=', dayFromSunday))
      .leftJoin('scheduleServiceAppointments as appointment', (join) =>
        join.onRef('appointment.shiftId', '=', 'shift.id')
          .on(sql`DATE(appointment.date) = DATE(${date})`)
          .on('appointment.productServiceId', '=', productServiceId)
          .on('appointment.isActive', '=', true)
          .on('appointment.branchId', '=', branchId)
          .on('appointment.statusId', '!=', appointmentCancelStatus?.id)
          .on('appointment.parentId', 'is', null))
      .select([
        'shift.id',
        'shift.start',
        'shift.end',
        sql<number>`COUNT(DISTINCT appointment.id)`.as('currentSlot'),
        sql<number>`COALESCE(slot_setting.max_slot, 0)`.as('maxSlot'),
      ])
      .where('shift.platformId', '=', platformId)
      .where('shift.isActive', '=', true)
      .groupBy([
        'shift.id',
        'shift.start',
        'shift.end',
        'slotSetting.maxSlot',
      ])
      .orderBy('shift.start', 'asc')
      .execute();

    return baseQuery;
  }

  async findShiftsWithScheduledStaffs(
    platformId: number,
    filter: FilterAvailableShiftsForAppointmentsWithScheduledStaffsDto,
  ) {
    const {
      branchId, date, staffIds,
    } = filter;

    const baseQuery = await this.prismaReplicaService.kysely
      .selectFrom('scheduleServiceShifts as shifts')
      .leftJoin('scheduleServiceSchedules as schedules', (join) =>
        join.onRef('shifts.id', '=', 'schedules.shiftId')
          .on('schedules.branchId', '=', branchId)
          .on('schedules.staffId', 'in', staffIds)
          .on('schedules.isActive', '=', true)
          .on('schedules.isBookable', '=', true)
          .on(sql`DATE(schedules.date) = DATE(${date})`))
      .select([
        'shifts.id',
        'shifts.start',
        'shifts.end',
        sql<number>`COUNT(DISTINCT schedules.staff_id)`.as('numberOfScheduledStaffs'),
      ])
      .where('shifts.platformId', '=', platformId)
      .where('shifts.isActive', '=', true)
      .groupBy([
        'shifts.id',
        'shifts.start',
        'shifts.end',
      ])
      .execute();

    return baseQuery;
  }

  async findShiftsWithAppointments(
    platformId: number,
    filter: FilterAvailableShiftsForAppointmentsWithScheduleSettingsDto,
    oldId?: number,
  ) {
    const {
      branchId, date, staffIds,
    } = filter;

    const appointmentCancelStatus = await this.prismaReplicaService.scheduleServiceAppointmentStatus.findFirst({
      where: {
        name: AppointmentStatusNames.CANCELED,
      },
    });

    const baseQuery = this.prismaReplicaService.kysely
      .with('allShifts', (eb) => eb
        .selectFrom('scheduleServiceShifts as shifts')
        .select([
          'shifts.id',
          'shifts.start',
          'shifts.end',
        ])
        .where('shifts.platformId', '=', platformId)
        .where('shifts.isActive', '=', true))
      .with('appointments', (eb) => eb
        .selectFrom('scheduleServiceAppointments as appointments')
        .where('appointments.platformId', '=', platformId)
        .where('appointments.branchId', '=', branchId)
        .where('appointments.statusId', '!=', appointmentCancelStatus?.id)
        .where('appointments.isActive', '=', true)
        .where('appointments.date', '=', date)
        .$if(!!oldId, (qb) =>
          qb.where('appointments.id', '!=', oldId)
            .where('appointments.parentId', '!=', oldId))
        .selectAll('appointments'))
      .with('shiftData', (eb) => eb
        .selectFrom('allShifts')
        .leftJoin('appointments', 'allShifts.id', 'appointments.shiftId')
        .leftJoin('scheduleServiceAppointmentParticipants as participants', (join) => join.onRef('participants.appointmentId', '=', 'appointments.id')
          .on('participants.staffId', 'in', staffIds)
          .on('participants.isActive', '=', true))
        .where((eb2) =>
          eb2.or([
            eb2('participants.staffId', 'is not', null),
            eb2.not(
              eb2.exists(
                eb2
                  .selectFrom('appointments as checkAppt')
                  .innerJoin('scheduleServiceAppointmentParticipants as checkPart', (join) =>
                    join
                      .onRef('checkPart.appointmentId', '=', 'checkAppt.id')
                      .on('checkPart.staffId', 'in', staffIds)
                      .on('checkPart.isActive', '=', true))
                  .whereRef('checkAppt.shiftId', '=', 'allShifts.id'),
              ),
            ),
          ]))
        .select([
          'allShifts.id',
          'allShifts.start',
          'allShifts.end',
          'participants.staffId',
          'participants.titleId',
          sql<number>`COUNT(DISTINCT appointments.customer_id)`.as('customerCount'),
        ])
        .groupBy([
          'allShifts.id',
          'allShifts.start',
          'allShifts.end',
          'participants.staffId',
          'participants.titleId',
        ]))
      .with('shiftsWithBlockInfo', (qb) => qb
        .selectFrom('shiftData as sd')
        .selectAll('sd')
        .select((sub) => [
          sub.case()
            .when(
              sql`sd.staff_id IS NOT NULL AND sd.title_id IS NOT NULL AND EXISTS(
                SELECT 1 
                FROM "appointments" block_appt
                LEFT JOIN "schedule_service_appointment_participants" block_part 
                    ON block_part."appointment_id" = block_appt."id" 
                    AND block_part."staff_id" = sd."staff_id"
                    AND block_part."title_id" = sd."title_id"
                    AND block_part."is_active" = 'true'
                WHERE block_appt."shift_id" = sd."id")`,
            )
            .then(1)
            .else(0)
            .end()
            .as('hasParentNullAppointment'),
        ]))
      .with('shiftWithSettings', (qb) => qb
        .selectFrom('shiftsWithBlockInfo as sbi')
        .leftJoin('scheduleServiceSettings as s', (join) => join
          .onRef('s.titleId', '=', 'sbi.titleId')
          .on('s.isActive', '=', true))
        .selectAll('sbi')
        .select([
          sql`COALESCE(s.shifts_count, 1)`.as('shiftsCount'),
          sql`COALESCE(s.max_number_of_customers, 1)`.as('maxNumberOfCustomers'),
          sql`ROW_NUMBER() OVER (ORDER BY sbi.start)`.as('shiftOrder'),
        ]))
      .selectFrom('shiftWithSettings as sws')
      .select((sub) => [
        'sws.id',
        'sws.start',
        'sws.end',
        'sws.staffId',
        'sws.titleId',
        'sws.customerCount',
        sub.case()
          .when(sql`
             sws.staff_id IS NOT NULL AND sws.title_id IS NOT NULL
             AND "sws"."customer_count" >= sws.max_number_of_customers
          `)
          .then(true)
          .when(sql`EXISTS(
            -- Tìm shift có appointment với parent_id = null ở phía sau
            SELECT 1 
            FROM shift_with_settings target_shift
            WHERE target_shift.has_parent_null_appointment = 1
                AND target_shift.shift_order > sws.shift_order
                AND sws.shift_order >= target_shift.shift_order - (target_shift.shifts_count - 1))`)
          .then(true)
          .else(false)
          .end()
          .as('isBlocked'),
      ])
      .orderBy('sws.start', 'asc')
      .execute();

    return baseQuery;
  }

  async findAvailableStaffs(
    platformId: number,
    filter: FilterAvailableStaffsRepositoryDto,
    maxNumberOfCustomersOfTitle: number,
  ) {
    const appointmentCancelStatus = await this.prismaReplicaService.scheduleServiceAppointmentStatus.findFirst({
      where: {
        name: AppointmentStatusNames.CANCELED,
      },
    });

    const {
      staffTitleIds, branchId, date, shiftIds, search, limit, offset, appointmentId = 0,
    } = filter;

    let baseQuery = this.prismaReplicaService.kysely
      .selectFrom('scheduleServiceSchedules as schedules')
      .select([
        'schedules.staffId',
        'schedules.username',
        'schedules.phone',
      ])
      .where('schedules.platformId', '=', platformId)
      .where('schedules.branchId', '=', branchId)
      .where('schedules.titleId', 'in', staffTitleIds)
      .where('schedules.isBookable', '=', true)
      .where('schedules.isActive', '=', true)
      .groupBy([
        'schedules.staffId',
        'schedules.username',
        'schedules.phone',
      ]);

    if (search) {
      baseQuery = baseQuery.where((eb) => eb.or([
        eb('schedules.username', 'ilike', `%${search}%`),
        eb('schedules.phone', 'ilike', `%${search}%`),
      ]));
    }

    if (offset) {
      baseQuery = baseQuery.offset(offset);
    }

    if (limit) {
      baseQuery = baseQuery.limit(limit);
    }

    if (date && shiftIds && shiftIds.length > 0 && maxNumberOfCustomersOfTitle) {
      baseQuery = baseQuery
        .leftJoin('scheduleServiceAppointments as appointments', (join) =>
          join.onRef('appointments.shiftId', '=', 'schedules.shiftId')
            .on('appointments.isActive', '=', true)
            .on('appointments.statusId', '!=', appointmentCancelStatus?.id)
            .on('appointments.branchId', '=', branchId)
            .on('appointments.id', '!=', appointmentId)
            .on('appointments.parentId', '!=', appointmentId)
            .on(sql`DATE(appointments.date) = DATE(${date})`))
        .leftJoin('scheduleServiceAppointmentParticipants as participants', (join) =>
          join.onRef('participants.appointmentId', '=', 'appointments.id')
            .onRef('participants.staffId', '=', 'schedules.staffId')
            .on('participants.isActive', '=', true))
        .where('schedules.date', '=', date)
        .where((eb) => eb('schedules.shiftId', 'in', shiftIds))
        .having((hb) => hb.and([
          hb(sql<number>`COUNT(DISTINCT schedules.shift_id)`, '=', shiftIds.length),
          hb(sql<number>`COUNT(DISTINCT CASE 
            WHEN participants.staff_id = "schedules"."staff_id" 
            THEN appointments.customer_id 
            ELSE NULL   
            END)`, '<', maxNumberOfCustomersOfTitle),
        ]));
    }

    const result = await baseQuery.execute();

    return result;
  }

  async findEarliestShiftWithSlot(platformId: number, dayFromSunday: number, branchId: number) {
    const baseQuery = await this.prismaReplicaService.kysely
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
}
