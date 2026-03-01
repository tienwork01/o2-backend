import { Injectable } from '@nestjs/common';
import { Errors } from '@n-constants';
import { BaseException } from '@n-exceptions';
import { Prisma } from '@prisma/client';
import { SlotSettingsRepository } from './slot-settings.repository';
import { UpdateSlotSettingsDto } from './dto/update-slot-settings.dto';
import { FilterSlotSettingsDto } from './dto/filter-slot-settings.dto';
import { WorkShiftsRepository } from '../work-shifts/work-shifts.repository';
import { CategoriesRepository } from '../categories/categories.repository';

type UpdateMaxSlotValues =
  [platform_id: number, branch_id: number, shift_id: number, product_service_id: number, day_from_sunday: number, max_slot: number];

@Injectable()
export class SlotSettingsService {
  constructor(
    private readonly slotSettingsRepository: SlotSettingsRepository,
    private readonly workShiftsRepository: WorkShiftsRepository,
    private readonly categoriesRepository: CategoriesRepository,
  ) { }

  async updateSlotSettings(platformId: number, data: UpdateSlotSettingsDto[]) {
    const slotSettingUpdateValues: UpdateMaxSlotValues[] = [];
    const slotSettingCreateValues: Prisma.ScheduleServiceSlotSettingCreateManyInput[] = [];

    const branchIds = [...new Set(data.map((item) => item.branchId))];
    const branchIdsExistence = await this.categoriesRepository.checkCategoriesExistence(branchIds, platformId, 'branch');
    if (!branchIdsExistence) {
      throw new BaseException(Errors.SLOT_SETTING.BRANCH_NOT_FOUND);
    }

    const shiftIds = [...new Set(data.map((item) => item.shiftId))];
    const checkShiftsExistence = await this.workShiftsRepository.checkShiftExistence(platformId, shiftIds);
    if (!checkShiftsExistence) {
      throw new BaseException(Errors.SLOT_SETTING.SHIFT_NOT_FOUND);
    }

    const productServiceIds = [...new Set(data.map((item) => item.productServiceId))];
    const checkProductServiceExistence = await this.categoriesRepository.checkCategoriesExistence(productServiceIds, platformId, 'product_service');
    if (!checkProductServiceExistence) {
      throw new BaseException(Errors.SLOT_SETTING.PRODUCT_SERVICE_SETTING_NOT_FOUND);
    }

    const slotSettings = await this.slotSettingsRepository.getSavedSlotSettings(platformId, branchIds);
    data.forEach((item) => {
      const slotSetting = slotSettings.find(
        (slot) =>
          slot.branchId === item.branchId &&
          slot.shiftId === item.shiftId &&
          slot.productServiceId === item.productServiceId &&
          slot.dayFromSunday === item.dayFromSunday,
      );

      if (slotSetting) {
        slotSettingUpdateValues.push([
          platformId, item.branchId, item.shiftId, item.productServiceId, item.dayFromSunday, item.maxSlot,
        ]);
      } else {
        slotSettingCreateValues.push({
          platformId,
          branchId: item.branchId,
          shiftId: item.shiftId,
          productServiceId: item.productServiceId,
          maxSlot: item.maxSlot,
          dayFromSunday: item.dayFromSunday,
        });
      }
    });

    if (slotSettingUpdateValues.length) {
      await this.slotSettingsRepository.updateSlotSettings(slotSettingUpdateValues);
    }

    if (slotSettingCreateValues.length) {
      await this.slotSettingsRepository.insertManySlotSettings(slotSettingCreateValues);
    }

    return true;
  }

  async getSlotSettings(platformId: number, filter: FilterSlotSettingsDto) {
    return this.slotSettingsRepository.getAllSlotSettings(platformId, filter);
  }
}
