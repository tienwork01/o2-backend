import { Injectable } from '@nestjs/common';
import { COMMON_CONSTANT, Errors } from '@n-constants';
import { BaseException } from '@n-exceptions';
import { makePaginationResponse } from '@n-utils';
import { CategoryType } from '@prisma/client';
import { ProductServiceSettingsRepository } from './product-service-settings.repository';
import { CreateProductServiceSettingDto } from './dto/create-product-service-setting.dto';
import { FilterProductServiceSettingDto } from './dto/filter-product-service-setting.dto';
import { UpdateProductServiceSettingDto } from './dto/update-product-service-setting.dto';
import { SettingsRepository } from '../settings/settings.repository';
import { CategoriesServices } from '../categories/categories.service';

@Injectable()
export class ProductServiceSettingsService {
  constructor(
    private readonly productServiceSettingsRepository: ProductServiceSettingsRepository,
    private readonly settingsRepository: SettingsRepository,
    private readonly categoriesServices: CategoriesServices,
  ) { }

  async createSetting(platformId: number, data: CreateProductServiceSettingDto) {
    const existedSetting = await this.productServiceSettingsRepository.findOne(platformId, data.productServiceId);

    if (existedSetting) {
      throw new BaseException(Errors.APPOINTMENT.PRODUCT_SERVICE_SETTING_EXISTED);
    }

    await this.checkValidAppointmentSetting(platformId, data.requiredTitleIds);

    await this.categoriesServices.checkValidCategories(platformId, data.requiredTitleIds, CategoryType.title);

    return this.productServiceSettingsRepository.create({
      data: {
        platformId,
        ...data,
      },
    });
  }

  async getListSettings(platformId: number, filter: FilterProductServiceSettingDto) {
    const { page, pageSize } = filter;
    const limit = pageSize || COMMON_CONSTANT.DEFAULT_PAGE_SIZE;
    const offset =
      pageSize * (page - 1) || COMMON_CONSTANT.DEFAULT_PAGE_SIZE * (COMMON_CONSTANT.DEFAULT_PAGE - 1);

    const total = await this.productServiceSettingsRepository.count(platformId, filter?.isActive, filter?.isMobileAppEnabled, filter?.search);
    const data = await this.productServiceSettingsRepository.findAll(platformId, offset, limit, filter?.isActive, filter?.isMobileAppEnabled, filter?.search);

    return makePaginationResponse(data, page, pageSize, total);
  }

  async updateSetting(platformId: number, id: number, data: UpdateProductServiceSettingDto) {
    const existedSetting = await this.productServiceSettingsRepository.findById(platformId, id);
    if (!existedSetting) {
      throw new BaseException(Errors.APPOINTMENT.PRODUCT_SERVICE_SETTING_NOT_FOUND);
    }

    if (data.requiredTitleIds) {
      await this.categoriesServices.checkValidCategories(platformId, data.requiredTitleIds, CategoryType.title);
      await this.checkValidAppointmentSetting(platformId, data.requiredTitleIds);
    }

    return this.productServiceSettingsRepository.update(id, data);
  }

  async checkValidAppointmentSetting(platformId: number, titleIds: number[]) {
    const existedSettings = await this.settingsRepository.findActiveByTitleIds(platformId, titleIds);

    if (existedSettings?.length !== titleIds.length) {
      throw new BaseException(Errors.APPOINTMENT.APPOINTMENT_SETTING_NOT_FOUND);
    }
  }

  async findSettingByProductServiceId(platformId: number, productServiceId: number) {
    return this.productServiceSettingsRepository.findByProductServiceId(platformId, productServiceId);
  }
}
