/* eslint-disable no-restricted-syntax */
import { Injectable } from '@nestjs/common';
import moment from 'moment-timezone';

import { COMMON_CONSTANT, Errors, ValidateConst } from '@n-constants';
import { makePaginationResponse, parseToISODate } from '@n-utils';
import { BaseException } from '@n-exceptions';
import { TIMEZONE_VN } from '@n-constants/timezone.constant';
import { LoyaltyPointRepository } from './loyalty-points.repository';
import { FilterLoyaltyPointParams } from './dto/filter-loyalty-point.dto';
import { CreateLoyaltyPointParams, ImportLoyaltyPointParams, ImportProductPriceResponse } from './dto/create-loyalty-point.dto';
import { TierRepository } from '../tiers/tiers.repository';
import { ProductRepository } from '../products/products.repository';
import { FilterLoyaltyPointByProductIdsParams } from './dto/filter-loyalty-point-by-productIds.dto';

type Creator = { creatorId: number, creatorName: string };

@Injectable()
export class LoyaltyPointService {
  constructor(
    private readonly loyaltyPointRepository: LoyaltyPointRepository,
    private readonly productRepository: ProductRepository,
    private readonly tierRepository: TierRepository,
  ) { }

  async findAll(
    platformId: number,
    filter: FilterLoyaltyPointParams,
  ) {
    filter.pageSize = filter.pageSize || COMMON_CONSTANT.DEFAULT_PAGE_SIZE;
    filter.page = filter.page || COMMON_CONSTANT.DEFAULT_PAGE;

    const data = await this.loyaltyPointRepository.findAll(platformId, filter);
    const { count } = await this.loyaltyPointRepository.count(platformId, filter);

    return makePaginationResponse(data, filter.page, filter.pageSize, Number(count));
  }

  async create(platformId: number, data: CreateLoyaltyPointParams) {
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
      throw new BaseException(Errors.PRODUCT.LOYALTY_POINT_TIME_INVALID);
    }

    const product = await this.productRepository.getProductById(platformId, data.productId);
    if (!product) {
      throw new BaseException(Errors.PRODUCT.PRODUCT_NOT_FOUND);
    }

    if (data.earningRate < ValidateConst.POINT_ACCUMULATION_RATE.min
      || data.earningRate > ValidateConst.POINT_ACCUMULATION_RATE.max) {
      throw new BaseException(Errors.PRODUCT.LOYALTY_POINT_EARNING_RATE_INVALID);
    }

    const isTierExisted = await this.tierRepository.checkTiersExistence(
      [data.tierId],
      platformId,
    );
    if (!isTierExisted) {
      throw new BaseException(Errors.PRODUCT.TIER_NOT_FOUND);
    }

    const loyaltyPoint = await this.loyaltyPointRepository.getLoyaltyPointOverlap(
      platformId,
      data.tierId,
      data.productId,
      data.start,
      data.end,
    );
    if (loyaltyPoint) {
      if (data.mode === 'override') {
        await this.loyaltyPointRepository.toggleActive(platformId, loyaltyPoint.id, false);
      } else {
        throw new BaseException(Errors.PRODUCT.LOYALTY_POINT_OVERLAPPING);
      }
    }

    return this.loyaltyPointRepository.create(platformId, data);
  }

  async toggleActive(platformId: number, id: number, isActive: boolean, mode: 'override' | 'strict') {
    const loyaltyPoint = await this.loyaltyPointRepository.findOne(platformId, id);
    if (!loyaltyPoint) {
      throw new BaseException(Errors.PRODUCT.COMMISSION_NOT_FOUND);
    }

    if (isActive) {
      const existLoyaltyPoint = await this.loyaltyPointRepository.getLoyaltyPointOverlap(
        platformId,
        loyaltyPoint.tierId,
        loyaltyPoint.productId,
        loyaltyPoint.start,
        loyaltyPoint.end,
      );

      if (existLoyaltyPoint) {
        if (mode === 'strict') {
          throw new BaseException(Errors.PRODUCT.LOYALTY_POINT_OVERLAPPING);
        } else {
          await this.loyaltyPointRepository.toggleActive(platformId, existLoyaltyPoint.id, false);
        }
      }
    }

    return this.loyaltyPointRepository.toggleActive(platformId, id, isActive);
  }

  async export(platformId: number, filter: FilterLoyaltyPointParams) {
    const data = await this.loyaltyPointRepository.findAll(platformId, filter, true);

    return data;
  }

  async getForTemplate(platformId: number) {
    const loyaltyPoints = await this.loyaltyPointRepository.getForTemplate(platformId);
    const tiers = await this.tierRepository.getForTemplate(platformId);
    return {
      loyaltyPoints,
      tiers,
    };
  }

  async findOne(platformId: number, id: number) {
    return this.loyaltyPointRepository.findOne(platformId, id);
  }

  async findByProductIds(platformId: number, filter: FilterLoyaltyPointByProductIdsParams) {
    const { productIds, tierId } = filter;
    return this.loyaltyPointRepository.findByProductIds(platformId, productIds, tierId);
  }

  async getCalculatedLoyaltyPoints(
    platformId: number,
    items: {
      productId: number,
      quantity: number,
      price: number,
    }[],
    tierId: number,
  ) {
    const listProductEarningRates = await this.loyaltyPointRepository.getListProductEarningRate(
      platformId,
      items.map((item) => item.productId),
      tierId,
    );

    const totalLoyaltyPoints = items.reduce((total, item) => {
      const productEarningRate = listProductEarningRates.find((earningRate) => earningRate.productId === item.productId);
      if (!productEarningRate) {
        return total;
      }
      const itemTotal = item.quantity * item.price * productEarningRate.earningRate;

      return total + itemTotal;
    }, 0);

    return totalLoyaltyPoints;
  }

  async createMany(platformId: number, creator: Creator, data: ImportLoyaltyPointParams[]) {
    const successData: ImportProductPriceResponse[] = [];
    const errorData: ImportLoyaltyPointParams[] = [];

    for await (const item of data) {
      try {
        if (!item.productSku) {
          throw new BaseException(Errors.INVALID_INPUT);
        }

        if (item.earningRate < ValidateConst.POINT_ACCUMULATION_RATE.min
          || item.earningRate > ValidateConst.POINT_ACCUMULATION_RATE.max) {
          throw new BaseException(Errors.PRODUCT.LOYALTY_POINT_EARNING_RATE_INVALID);
        }

        const timeZone = 'Asia/Ho_Chi_Minh';
        const momentDateTime = moment.tz(timeZone).startOf('day');

        if (
          moment(item.start).isBefore(momentDateTime, 'day') ||
          (item.end && (
            moment(item.start).isAfter(item.end, 'day') ||
            momentDateTime.isAfter(item.end, 'day')
          )) ||
          (!item.end && moment(item.start).isBefore(momentDateTime))
        ) {
          throw new BaseException(Errors.PRODUCT.LOYALTY_POINT_TIME_INVALID);
        }

        const product = await this.productRepository.getProductBySku(item.productSku);

        if (!product) {
          throw new BaseException(Errors.PRODUCT.PRODUCT_NOT_FOUND);
        }

        const createdLoyaltyPoint = await this.create(platformId, {
          productId: product.id,
          tierId: item.tierId,
          earningRate: item.earningRate,
          start: item.start ? parseToISODate(item.start, 'from') : undefined,
          end: item.end ? parseToISODate(item.end, 'to') : undefined,
          creatorId: creator.creatorId,
          creatorName: creator.creatorName,
          mode: item.mode,
        });

        const successLoyaltyPoint = await this.loyaltyPointRepository.findOne(platformId, createdLoyaltyPoint.id);

        successData.push(successLoyaltyPoint);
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
