import { Injectable } from '@nestjs/common';
import moment from 'moment-timezone';

import { Errors } from '@n-constants';
import { BaseException } from '@n-exceptions';
import { CustomerServiceTier } from '@prisma/client';
import { TiersRepository } from './tiers.repository';
import { CreateTierDto } from './dtos/create-tier.dto';
import { UpdateTierDto } from './dtos/update-tier.dto';
import { FilterTierDto } from './dtos/filter-tier.dto';

@Injectable()
export class TiersService {
  constructor(private readonly tierRepository: TiersRepository) { }

  async getListTiers(platformId: number, filter: FilterTierDto) {
    return this.tierRepository.getListTiers(platformId, filter);
  }

  async getTiersByIds(platformId: number, ids: number[]) {
    return this.tierRepository.getTiersByIds(platformId, ids);
  }

  async createTier(platformId: number, data: CreateTierDto) {
    this.validateTierData(data);

    const overlapMinMax = await this.tierRepository.getOverlapMinMax(data.minAccumulatedPoint, data.maxAccumulatedPoint);
    if (overlapMinMax.length === 0) {
      return this.tierRepository.create({
        data: {
          ...data,
          platformId,
          startDate: data.startDate,
          endDate: data.endDate ? data.endDate : null,
        },
      });
    }

    await this.checkOverlapStartEnd(data, overlapMinMax);

    return this.tierRepository.create({
      data: {
        ...data,
        platformId,
        startDate: data.startDate,
        endDate: data.endDate ? data.endDate : null,
      },
    });
  }

  async updateTier(id: number, platformId: number, data: UpdateTierDto) {
    const tier = await this.tierRepository.getTierById(id);

    if (!tier) {
      throw new BaseException(Errors.TIER.TIER_NOT_FOUND);
    }

    this.validateTierData(data);

    const overlapMinMax = await this.tierRepository.getOverlapMinMax(data.minAccumulatedPoint, data.maxAccumulatedPoint, id);
    if (overlapMinMax.length === 0) {
      return this.tierRepository.update(id, platformId, {
        name: data.name,
        color: data.color,
        isActive: data.isActive,
        startDate: data.startDate ? data.startDate : undefined,
        endDate: data.endDate ? data.endDate : undefined,
        maxAccumulatedPoint: data.maxAccumulatedPoint,
        minAccumulatedPoint: data.minAccumulatedPoint,
      });
    }

    await this.checkOverlapStartEnd(data, overlapMinMax);

    return this.tierRepository.update(id, platformId, {
      name: data.name,
      color: data.color,
      isActive: data.isActive,
      startDate: data.startDate ? data.startDate : undefined,
      endDate: data.endDate ? data.endDate : undefined,
      maxAccumulatedPoint: data.maxAccumulatedPoint,
      minAccumulatedPoint: data.minAccumulatedPoint,
    });
  }

  async checkOverlapStartEnd(data: CreateTierDto | UpdateTierDto | CustomerServiceTier, overlapMinMax: CustomerServiceTier[]) {
    const overlappingTiers = overlapMinMax.filter((tier) =>
      (moment(data.startDate) >= moment(tier.startDate) && moment(data.startDate) <= moment(tier.endDate)) ||
      (moment(data.endDate) >= moment(tier.startDate) && moment(data.endDate) <= moment(tier.endDate)) ||
      (moment(tier.startDate) >= moment(data.startDate) && moment(tier.startDate) <= moment(data.endDate)) ||
      (moment(tier.endDate) >= moment(data.startDate) && moment(tier.endDate) <= moment(data.endDate)));

    if (overlappingTiers.length > 0) {
      throw new BaseException(Errors.TIER.OVERLAPPING_TIER);
    }
  }

  validateTierData(data: CreateTierDto | UpdateTierDto | CustomerServiceTier) {
    if (data.minAccumulatedPoint >= data.maxAccumulatedPoint && data.maxAccumulatedPoint > 0) {
      throw new BaseException(Errors.TIER.INVALID_TRANSACTION_RANGE);
    }

    if (moment(data.startDate) >= moment(data.endDate)) {
      throw new BaseException(Errors.TIER.INVALID_DATE_RANGE);
    }
  }

  async updateTierStatus(id: number, platformId: number, isActive: boolean) {
    const existTier = await this.tierRepository.getTierById(id);

    if (!existTier) {
      throw new BaseException(Errors.TIER.TIER_NOT_FOUND);
    }

    const overlapMinMax = await this.tierRepository.getOverlapMinMax(existTier.minAccumulatedPoint, existTier.maxAccumulatedPoint, id);
    if (overlapMinMax.length === 0) {
      return this.tierRepository.update(id, platformId, {
        isActive,
      });
    }

    await this.checkOverlapStartEnd(existTier, overlapMinMax);

    return this.tierRepository.update(id, platformId, {
      isActive,
    });
  }
}
