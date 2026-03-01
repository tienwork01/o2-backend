import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { sql } from 'kysely';
import { updateMultiLineValue } from '@n-utils/prisma.util';
import { WEEKDAY_NUMBER } from '@n-constants/common.constant';
import { UpdateSlotSettingsDto } from './dto/update-slot-settings.dto';
import { FilterSlotSettingsDto } from './dto/filter-slot-settings.dto';

type UpdateMaxSlotValues =
  [platform_id: number, branch_id: number, shift_id: number, product_service_id: number, day_from_sunday: number, max_slot: number];

@Injectable()
export class SlotSettingsRepository {
  constructor(private readonly prismaService: PrismaService) { }

  async upsertSlotSettings(platformId: number, data: UpdateSlotSettingsDto) {
    return this.prismaService.scheduleServiceSlotSetting.upsert({
      where: {
        platformId_branchId_shiftId_productServiceId_dayFromSunday: {
          platformId,
          branchId: data.branchId,
          shiftId: data.shiftId,
          productServiceId: data.productServiceId,
          dayFromSunday: data.dayFromSunday,
        },
      },
      update: data,
      create: {
        platformId,
        branchId: data.branchId,
        shiftId: data.shiftId,
        productServiceId: data.productServiceId,
        dayFromSunday: data.dayFromSunday,
        ...data,
      },
    });
  }

  // async getAllSlotSettings(platformId: number, filter: FilterSlotSettingsDto) {
  //   const daysSubquery = sql`
  //   (SELECT unnest(ARRAY[${sql.join(Object.values(WeekDay))}]::text[]) as day)
  // `;

  //   return this.prismaService.kysely
  //     .selectFrom('scheduleServiceShifts as shift')
  //     .innerJoin(
  //       'scheduleServiceCategories as productService',
  //       (join) => join
  //         .on('productService.platformId', '=', platformId)
  //         .on('productService.isActive', '=', true)
  //         .on(sql`CAST("product_service".category_type as text)`, '=', 'product_service'),
  //     )
  //     .innerJoin(
  //       daysSubquery.as('days'),
  //       (join) => join.onTrue(),
  //     )
  //     .leftJoin(
  //       'scheduleServiceSlotSettings as slotSetting',
  //       (join) => join
  //         .onRef('slotSetting.shiftId', '=', 'shift.id')
  //         .onRef('slotSetting.productServiceId', '=', 'productService.id')
  //         .on('slotSetting.branchId', '=', filter.branchId)
  //         .on('slotSetting.isActive', '=', true)
  //         .on(sql`CAST(slot_setting.day as text) = days.day`),
  //     )
  //     .select([
  //       'shift.id as shiftId',
  //       'shift.start as shiftStart',
  //       'shift.end as shiftEnd',
  //       'productService.id as productServiceId',
  //       'productService.name as productServiceName',
  //       sql<number>`COALESCE(slot_setting.max_slot, 0)`.as('maxSlot'),
  //       sql<number>`${filter.branchId}`.as('branchId'),
  //       sql<WeekDay>`days.day::"WeekDay"`.as('day'),
  //     ])
  //     .where('shift.platformId', '=', platformId)
  //     .where('shift.isActive', '=', true)
  //     .execute();
  // }

  async getAllSlotSettings(platformId: number, filter: FilterSlotSettingsDto) {
    const daysSubquery = sql`
      (SELECT unnest(ARRAY[${sql.join(Object.values(WEEKDAY_NUMBER))}]::integer[]) as day)
    `;

    return this.prismaService.kysely
      .selectFrom('scheduleServiceShifts as shift')
      .innerJoin(
        'scheduleServiceCategories as productService',
        (join) => join
          .on('productService.platformId', '=', platformId)
          .on('productService.isActive', '=', true)
          .on(sql`CAST("product_service".category_type as text)`, '=', 'product_service'),
      )
      .innerJoin(
        daysSubquery.as('days'),
        (join) => join.onTrue(),
      )
      .leftJoin(
        'scheduleServiceSlotSettings as slotSetting',
        (join) => join
          .onRef('slotSetting.shiftId', '=', 'shift.id')
          .onRef('slotSetting.productServiceId', '=', 'productService.id')
          .on('slotSetting.branchId', '=', filter.branchId)
          .on('slotSetting.isActive', '=', true)
          .on(sql`CAST(slot_setting.day_from_sunday as integer) = days.day`),
      )
      .select([
        sql<number>`days.day::int`.as('dayFromSunday'),
        sql<any>`json_agg(
          json_build_object(
            'shiftId', shift.id,
            'shiftStart', shift.start,
            'shiftEnd', shift.end,
            'productServiceId', "product_service".id,
            'productServiceName', "product_service".name,
            'maxSlot', COALESCE(slot_setting.max_slot, 0),
            'branchId', ${filter.branchId}
          ) ORDER BY shift.start
        )`.as('items'),
      ])
      .where('shift.platformId', '=', platformId)
      .where('shift.isActive', '=', true)
      .groupBy(sql<number>`days.day::int`)
      .execute();
  }

  async getSavedSlotSettings(platformId: number, branchIds: number[]) {
    return this.prismaService.scheduleServiceSlotSetting.findMany({
      where: {
        platformId,
        branchId: { in: branchIds },
      },
    });
  }

  async insertManySlotSettings(data: Prisma.ScheduleServiceSlotSettingCreateManyInput[]) {
    return this.prismaService.scheduleServiceSlotSetting.createMany({
      data,
    });
  }

  async updateSlotSettings(values: UpdateMaxSlotValues[]) {
    await updateMultiLineValue<UpdateMaxSlotValues>(
      this.prismaService,
      'schedule_service_slot_settings',
      'max_slot',
      ['platform_id', 'branch_id', 'shift_id', 'product_service_id', 'day_from_sunday'],
      values,
    );
  }
}
