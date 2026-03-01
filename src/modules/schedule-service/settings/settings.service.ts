import { Injectable } from '@nestjs/common';
import { BaseException } from '@n-exceptions';
import { Errors, COMMON_CONSTANT } from '@n-constants';
import { makePaginationResponse } from '@n-utils';
import { CreateSettingDto } from './dto/create-setting.dto';
import { UpdateSettingDto } from './dto/update-setting.dto';
import { SettingsRepository } from './settings.repository';
import { FilterSettingDto } from './dto/filter-setting.dto';
import { ProductServiceSettingsRepository } from '../product-service-settings/product-service-settings.repository';

@Injectable()
export class SettingsService {
  constructor(
    private readonly settingsRepository: SettingsRepository,
    private readonly productServiceSettingsRepository: ProductServiceSettingsRepository,
  ) { }

  async createSetting(platformId: number, data: CreateSettingDto) {
    const existedSetting = await this.settingsRepository.findOne(platformId, data.titleId);

    if (existedSetting) {
      throw new BaseException(Errors.APPOINTMENT.APPOINTMENT_SETTING_EXISTED);
    }
    return this.settingsRepository.create({
      data: {
        platformId,
        ...data,
      },
    });
  }

  async getListSettings(platformId: number, filter: FilterSettingDto) {
    const { page, pageSize } = filter;
    const limit = pageSize || COMMON_CONSTANT.DEFAULT_PAGE_SIZE;
    const offset =
      pageSize * (page - 1) || COMMON_CONSTANT.DEFAULT_PAGE_SIZE * (COMMON_CONSTANT.DEFAULT_PAGE - 1);

    const total = await this.settingsRepository.count(platformId, filter?.isActive, filter?.search);
    const data = await this.settingsRepository.findAll(platformId, offset, limit, filter?.isActive, filter?.search);

    return makePaginationResponse(data, page, pageSize, total);
  }

  async updateSetting(platformId: number, id: number, data: UpdateSettingDto) {
    const existedSetting = await this.settingsRepository.findById(platformId, id);
    if (!existedSetting) {
      throw new BaseException(Errors.APPOINTMENT.APPOINTMENT_SETTING_NOT_FOUND);
    }

    if (data.isActive === false && existedSetting.isActive === true) {
      const productServices = await this.productServiceSettingsRepository.checkTitleIdInUse(platformId, existedSetting.titleId);

      if (productServices) {
        throw new BaseException(Errors.APPOINTMENT.APPOINTMENT_SETTING_IN_USE);
      }
    }

    return this.settingsRepository.update(id, data);
  }

  async getSettingById(platformId: number, id: number) {
    const setting = await this.settingsRepository.findById(platformId, id);
    if (!setting) {
      throw new BaseException(Errors.APPOINTMENT.APPOINTMENT_SETTING_NOT_FOUND);
    }
    return setting;
  }
}
