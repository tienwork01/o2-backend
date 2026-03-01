import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { allRecordsCondition } from '@n-utils';

@Injectable()
export class ZaloRepository {
  constructor(private readonly prisma: PrismaService) {}

  async createRefreshToken(data: Prisma.NotificationServiceZaloRefreshTokenCreateInput) {
    return this.prisma.notificationServiceZaloRefreshToken.create({
      data,
    });
  }

  async findNewestRefreshToken(platformId: number) {
    return this.prisma.notificationServiceZaloRefreshToken.findFirst({
      where: {
        platformId,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async findZaloAccountByChannelType(platformId: number, channelType: string) {
    // Find OA account based on channel type (OTP or CARE)
    return this.prisma.notificationServiceZaloAccount.findFirst({
      where: {
        platformId,
        oaName: {
          contains: channelType,
          mode: 'insensitive',
        },
        isActive: true,
      },
    });
  }

  async findZaloAccountById(id: number) {
    return this.prisma.notificationServiceZaloAccount.findUnique({
      where: { id },
    });
  }

  async findNotificationTemplate(templateId: number) {
    return this.prisma.notificationServiceNotificationTemplate.findUnique({
      where: { id: templateId },
      include: {
        zaloOa: true,
      },
    });
  }

  async countZaloAccounts(
    platformId: number,
    isActive?: boolean[],
    search?: string,
  ) {
    const conditionActive = isActive ? {
      OR: isActive.map((item) => ({
        isActive: item,
      })),
    } : {
      ...allRecordsCondition,
    };

    const conditionSearch = search ? {
      OR: [
        { oaName: { contains: search, mode: Prisma.QueryMode.insensitive } },
        { appId: { contains: search, mode: Prisma.QueryMode.insensitive } },
      ],
    } : {};

    return this.prisma.notificationServiceZaloAccount.count({
      where: {
        platformId,
        ...conditionActive,
        ...conditionSearch,
      },
    });
  }

  async findZaloAccounts(
    platformId: number,
    offset: number,
    limit: number,
    isActive?: boolean[],
    search?: string,
  ) {
    const conditionActive = isActive ? {
      OR: isActive.map((item) => ({
        isActive: item,
      })),
    } : {
      ...allRecordsCondition,
    };

    const conditionSearch = search ? {
      OR: [
        { oaName: { contains: search, mode: Prisma.QueryMode.insensitive } },
        { appId: { contains: search, mode: Prisma.QueryMode.insensitive } },
      ],
    } : {};

    return this.prisma.notificationServiceZaloAccount.findMany({
      where: {
        platformId,
        ...conditionActive,
        ...conditionSearch,
      },
      select: {
        id: true,
        platformId: true,
        oaName: true,
        appId: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
      skip: offset,
      take: limit,
      orderBy: {
        createdAt: 'desc',
      },
    });
  }
}
