import { Injectable } from '@nestjs/common';

import { allRecordsCondition } from '@n-utils';
import { Prisma, ScheduleServiceProductServiceSetting } from '@prisma/client';
import { SortOrder } from '@n-constants';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';

@Injectable()
export class ProductServiceSettingsRepository {
  constructor(
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
  ) { }

  async findByProductServiceId(platformId: number, productServiceId: number) {
    return this.txHost.tx.scheduleServiceProductServiceSetting.findFirst({
      where: {
        platformId,
        productServiceId,
        ...allRecordsCondition,
      },
    });
  }

  async create(data: Prisma.ScheduleServiceProductServiceSettingCreateArgs): Promise<ScheduleServiceProductServiceSetting> {
    return this.txHost.tx.scheduleServiceProductServiceSetting.create(data);
  }

  async findOne(platformId: number, productServiceId: number) {
    return this.txHost.tx.scheduleServiceProductServiceSetting.findFirst({
      where: {
        platformId,
        productServiceId,
        ...allRecordsCondition,
      },
    });
  }

  async findById(platformId: number, id: number) {
    return this.txHost.tx.scheduleServiceProductServiceSetting.findFirst({
      where: {
        platformId,
        id,
        ...allRecordsCondition,
      },
    });
  }

  async count(platformId: number, isActive?: boolean[], isMobileAppEnabled?: boolean[], search?: string) {
    const conditionActive = isActive ? {
      OR: isActive.map((item) => ({
        isActive: item,
      })),
    } : {
      ...allRecordsCondition,
    };
    const conditionMobileAppEnabled = isMobileAppEnabled ? {
      OR: isMobileAppEnabled.map((item) => ({
        isMobileAppEnabled: item,
      })),
    } : {};

    return this.txHost.tx.scheduleServiceProductServiceSetting.count({
      where: {
        platformId,
        ...conditionActive,
        ...conditionMobileAppEnabled,
        ...(search && {
          categoryProductService: {
            name: {
              contains: search,
              mode: 'insensitive',
            },
          },
        }),
      },
    });
  }

  async findAll(platformId: number, offset?: number, limit?: number, isActive?: boolean[], isMobileAppEnabled?: boolean[], search?: string) {
    const conditionActive = isActive ? {
      OR: isActive.map((item) => ({
        isActive: item,
      })),
    } : {
      ...allRecordsCondition,
    };
    const conditionMobileAppEnabled = isMobileAppEnabled ? {
      OR: isMobileAppEnabled.map((item) => ({
        isMobileAppEnabled: item,
      })),
    } : {};

    return this.txHost.tx.scheduleServiceProductServiceSetting.findMany({
      select: {
        id: true,
        productServiceId: true,
        categoryProductService: {
          select: {
            id: true,
            name: true,
          },
        },
        platformId: true,
        requiredTitleIds: true,
        isActive: true,
        isMobileAppEnabled: true,
        createdAt: true,
        updatedAt: true,
      },
      where: {
        platformId,
        ...conditionActive,
        ...conditionMobileAppEnabled,
        ...(search && {
          categoryProductService: {
            name: {
              contains: search,
              mode: 'insensitive',
            },
          },
        }),
      },
      ...(offset && limit) && {
        skip: offset,
        take: limit,
      },
      orderBy: {
        createdAt: SortOrder.DESC,
      },
    });
  }

  async update(id: number, data: Prisma.ScheduleServiceSettingUpdateWithoutCategoryTitleInput) {
    return this.txHost.tx.scheduleServiceProductServiceSetting.update({
      where: { id },
      data,
    });
  }

  async checkTitleIdInUse(platformId: number, titleId: number) {
    return this.txHost.tx.scheduleServiceProductServiceSetting.findFirst({
      where: {
        platformId,
        requiredTitleIds: {
          has: titleId,
        },
      },
    });
  }
}
