/* eslint-disable no-restricted-syntax */
import { Injectable } from '@nestjs/common';
import moment from 'moment-timezone';

import { COMMON_CONSTANT, Errors } from '@n-constants';
import { BaseException } from '@n-exceptions';
import { makePaginationResponse, parseToISODate } from '@n-utils';
import { CategoryType } from '@prisma/client';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { CategoriesRepository } from '../categories/categories.repository';
import { CommissionTypeRepository } from '../commission-types/commission-types.repository';
import { ProductRepository } from '../products/products.repository';
import { CommissionRepository } from './commissions.repository';
import { CreateCommissionParams, ImportCommissionParams, ImportProductPriceResponse } from './dto/create-commission.dto';
import { FilterCommissionParams } from './dto/filter-commission.dto';

type Creator = { creatorId: number, creatorName: string };

@Injectable()
export class CommissionService {
  constructor(
    private readonly commissionRepository: CommissionRepository,
    private readonly commissionTypeRepository: CommissionTypeRepository,
    private readonly productRepository: ProductRepository,
    private readonly categoryRepository: CategoriesRepository,
  ) { }

  async create(platformId: number, data: CreateCommissionParams) {
    const timeZone = 'Asia/Ho_Chi_Minh';
    const momentDateTime = moment.tz(timeZone).startOf('day');

    if (
      moment(data.start).isBefore(momentDateTime, 'day') ||
      (data.end && (
        moment(data.start).isAfter(data.end, 'day') ||
        momentDateTime.isAfter(data.end, 'day')
      )) ||
      (!data.end && moment(data.start).isBefore(momentDateTime))
    ) {
      throw new BaseException(Errors.PRODUCT.COMMISSION_TIME_INVALID);
    }

    const product = await this.productRepository.getProductById(platformId, data.productId);
    if (!product) {
      throw new BaseException(Errors.PRODUCT.PRODUCT_NOT_FOUND);
    }

    const isTitleIdExisted = await this.categoryRepository.checkCategoriesExistence(
      [data.titleId],
      platformId,
      CategoryType.title,
    );
    if (!isTitleIdExisted) {
      throw new BaseException(Errors.PRODUCT.TITLE_NOT_FOUND);
    }

    const commissionType = await this.commissionTypeRepository.checkTypeExistence(data.typeId, platformId);
    if (!commissionType) {
      throw new BaseException(Errors.PRODUCT.COMMISSION_TYPE_NOT_FOUND);
    }

    const overlappingCommissionIds = (await this.commissionRepository.getCommissionOverlapIds(
      platformId,
      data.titleId,
      data.typeId,
      data.productId,
      data.start,
      data.end,
    )).map((item) => item.id);
    if (!!overlappingCommissionIds && overlappingCommissionIds.length > 0) {
      if (data.mode === 'override') {
        await this.commissionRepository.toggleActive(platformId, overlappingCommissionIds, false);
      } else {
        throw new BaseException(Errors.PRODUCT.COMMISSION_OVERLAPPING);
      }
    }

    return this.commissionRepository.create(platformId, data);
  }

  async findAll(
    platformId: number,
    filter: FilterCommissionParams,
  ) {
    filter.pageSize = filter.pageSize || COMMON_CONSTANT.DEFAULT_PAGE_SIZE;
    filter.page = filter.page || COMMON_CONSTANT.DEFAULT_PAGE;

    const data = await this.commissionRepository.findAll(platformId, filter);
    const { count } = await this.commissionRepository.count(platformId, filter);

    return makePaginationResponse(data, filter.page, filter.pageSize, Number(count));
  }

  async findOne(platformId: number, id: number) {
    return this.commissionRepository.findOne(platformId, id);
  }

  async export(platformId: number, filter: FilterCommissionParams) {
    const data = await this.commissionRepository.findAll(platformId, filter, true);

    return data;
  }

  async toggleActive(platformId: number, id: number, isActive: boolean, mode: 'override' | 'strict') {
    const commission = await this.commissionRepository.findOne(platformId, id);
    if (!commission) {
      throw new BaseException(Errors.PRODUCT.COMMISSION_NOT_FOUND);
    }

    if (isActive) {
      const overlappingCommissionIds = (await this.commissionRepository.getCommissionOverlapIds(
        platformId,
        commission.titleId,
        commission.typeId,
        commission.productId,
        commission.start,
        commission.end,
      )).map((item) => item.id);

      if (!!overlappingCommissionIds && overlappingCommissionIds.length > 0) {
        if (mode === 'strict') {
          throw new BaseException(Errors.PRODUCT.COMMISSION_OVERLAPPING);
        } else {
          await this.commissionRepository.toggleActive(platformId, overlappingCommissionIds, false);
        }
      }
    }

    return this.commissionRepository.toggleActive(platformId, [id], isActive);
  }

  async getForTemplate(platformId: number) {
    const commissions = await this.commissionRepository.getForTemplate(platformId);
    const titles = await this.categoryRepository.getForTemplate(platformId, CategoryType.title);
    const commissionTypes = await this.commissionTypeRepository.findAll(platformId);
    return {
      commissions,
      titles,
      commissionTypes,
    };
  }

  async createMany(platformId: number, creator: Creator, data: ImportCommissionParams[]) {
    const successData: ImportProductPriceResponse[] = [];
    const errorData: ImportCommissionParams[] = [];

    for await (const item of data) {
      try {
        const {
          productSku, typeId, titleId, commissionRate, commissionCash, start,
        } = item;
        if (!productSku || !typeId || !titleId || (!commissionRate && commissionRate !== 0) || (!commissionCash && commissionCash !== 0) || !start) {
          throw new BaseException(Errors.INVALID_INPUT);
        }

        const product = await this.productRepository.getProductBySku(item.productSku);
        if (!product) {
          throw new BaseException(Errors.PRODUCT.PRODUCT_NOT_FOUND);
        }

        const createdCommission = await this.create(platformId, {
          productId: product.id,
          titleId: item.titleId,
          typeId: item.typeId,
          commissionCash: item.commissionCash,
          commissionRate: item.commissionRate,
          start: item.start ? parseToISODate(item.start, 'from') : undefined,
          end: item.end ? parseToISODate(item.end, 'to') : undefined,
          creatorId: creator.creatorId,
          creatorName: creator.creatorName,
          mode: item.mode,
        });

        const successCommission = await this.commissionRepository.findOne(platformId, createdCommission.id);

        successData.push(successCommission);
      } catch (error) {
        errorData.push({
          ...item,
          start: item.start ? moment(item.start).tz(TIMEZONE_VN).format(COMMON_CONSTANT.DISPLAY_DATE_FORMAT) : undefined,
          end: item.end ? moment(item.end).tz(TIMEZONE_VN).format(COMMON_CONSTANT.DISPLAY_DATE_FORMAT) : undefined,
          errorMessage: error?.response?.message,
        });
      }
    }

    return { successData, errorData };
  }
}
