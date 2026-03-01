import { Injectable } from '@nestjs/common';
import { Prisma, ScheduleServiceSetting } from '@prisma/client';

import { SortOrder } from '@n-constants';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { allRecordsCondition } from '@n-utils';

@Injectable()
export class SettingsRepository {
  constructor(
    private readonly prismaService: PrismaService,
  ) { }

  create(data: Prisma.ScheduleServiceSettingCreateArgs): Promise<ScheduleServiceSetting> {
    return this.prismaService.scheduleServiceSetting.create(data);
  }

  findOne(platformId: number, titleId: number) {
    return this.prismaService.scheduleServiceSetting.findFirst({
      where: {
        platformId,
        titleId,
        ...allRecordsCondition,
      },
    });
  }

  findById(platformId: number, id: number) {
    return this.prismaService.scheduleServiceSetting.findFirst({
      where: {
        platformId,
        id,
        ...allRecordsCondition,
      },
    });
  }

  async findActiveByTitleIds(platformId: number, titleIds: number[]) {
    return this.prismaService.scheduleServiceSetting.findMany({
      where: {
        platformId,
        titleId: {
          in: titleIds,
        },
      },
    });
  }

  count(platformId: number, isActive?: boolean[], search?: string) {
    const conditionActive = isActive ? {
      OR: isActive.map((item) => ({
        isActive: item,
      })),
    } : {
      ...allRecordsCondition,
    };
    return this.prismaService.scheduleServiceSetting.count({
      where: {
        platformId,
        ...conditionActive,
        ...(search && {
          categoryTitle: {
            name: {
              contains: search,
              mode: 'insensitive',
            },
          },
        }),
      },
    });
  }

  findAll(platformId: number, offset?: number, limit?: number, isActive?: boolean[], search?: string) {
    const conditionActive = isActive ? {
      OR: isActive.map((item) => ({
        isActive: item,
      })),
    } : {
      ...allRecordsCondition,
    };
    return this.prismaService.scheduleServiceSetting.findMany({
      select: {
        id: true,
        titleId: true,
        categoryTitle: {
          select: {
            id: true,
            name: true,
          },
        },
        platformId: true,
        maxNumberOfCustomers: true,
        shiftsCount: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
      where: {
        platformId,
        ...conditionActive,
        ...(search && {
          categoryTitle: {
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

  update(id: number, data: Prisma.ScheduleServiceSettingUpdateWithoutCategoryTitleInput) {
    return this.prismaService.scheduleServiceSetting.update({
      where: { id },
      data,
    });
  }
}
