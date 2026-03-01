import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { allRecordsCondition, convertToHtmlEntities } from '@n-utils';
import { NotificationChannel, Prisma } from '@prisma/client';

@Injectable()
export class NotificationTemplateRepository {
  constructor(
    private readonly prismaService: PrismaService,
  ) { }

  async findOne(
    platformId: number,
    id: number,
  ) {
    return this.prismaService.notificationServiceNotificationTemplate.findFirst({
      where: {
        platformId,
        id,
      },
    });
  }

  async count(
    platformId: number,
    isActive?: boolean[],
    channel?: NotificationChannel[],
    search?: string,
    creatorIds?: number[],
    fromCreatedAt?: Date,
    toCreatedAt?: Date,
  ) {
    const conditionActive = (isActive && isActive.length > 0) ? {
      OR: isActive.map((item) => ({
        isActive: item,
      })),
    } : allRecordsCondition;

    const conditionChannel = channel && channel.length > 0 ? {
      channel: { in: channel },
    } : {};

    const conditionCreator = creatorIds && creatorIds.length > 0 ? {
      createdById: { in: creatorIds },
    } : {};

    const conditionCreatedAt = (fromCreatedAt || toCreatedAt)
      ? {
        createdAt: {
          ...(fromCreatedAt && { gte: fromCreatedAt }),
          ...(toCreatedAt && { lte: toCreatedAt }),
        },
      }
      : {};

    // For name/code we search by raw text; for message we need to match HTML content
    const searchForMessage = search ? convertToHtmlEntities(search) : undefined;

    return this.prismaService.notificationServiceNotificationTemplate.count({
      where: {
        platformId,
        ...conditionChannel,
        ...conditionCreator,
        ...conditionCreatedAt,
        ...(search ? {
          AND: [
            conditionActive,
            {
              OR: [
                { code: { contains: search, mode: Prisma.QueryMode.insensitive } },
                { name: { contains: search, mode: Prisma.QueryMode.insensitive } },
                ...(searchForMessage ? [
                  { message: { contains: searchForMessage, mode: Prisma.QueryMode.insensitive } },
                ] : []),
              ],
            },
          ],
        } : conditionActive),
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async findAll(
    platformId: number,
    offset?: number,
    limit?: number,
    isActive?: boolean[],
    channel?: NotificationChannel[],
    search?: string,
    creatorIds?: number[],
    fromCreatedAt?: Date,
    toCreatedAt?: Date,
  ) {
    const conditionActive = (isActive && isActive.length > 0) ? {
      OR: isActive.map((item) => ({
        isActive: item,
      })),
    } : allRecordsCondition;

    const conditionChannel = channel && channel.length > 0 ? {
      channel: { in: channel },
    } : {};

    const conditionCreator = creatorIds && creatorIds.length > 0 ? {
      createdById: { in: creatorIds },
    } : {};

    const conditionCreatedAt = (fromCreatedAt || toCreatedAt)
      ? {
        createdAt: {
          ...(fromCreatedAt && { gte: fromCreatedAt }),
          ...(toCreatedAt && { lte: toCreatedAt }),
        },
      }
      : {};

    // For name/code we search by raw text; for message we need to match HTML content
    const searchForMessage = search ? convertToHtmlEntities(search) : undefined;

    return this.prismaService.notificationServiceNotificationTemplate.findMany({
      where: {
        platformId,
        ...conditionChannel,
        ...conditionCreator,
        ...conditionCreatedAt,
        ...(search ? {
          AND: [
            conditionActive,
            {
              OR: [
                { code: { contains: search, mode: Prisma.QueryMode.insensitive } },
                { name: { contains: search, mode: Prisma.QueryMode.insensitive } },
                ...(searchForMessage ? [
                  { message: { contains: searchForMessage, mode: Prisma.QueryMode.insensitive } },
                ] : []),
              ],
            },
          ],
        } : conditionActive),
      },
      include: {
        zaloOa: {
          select: {
            id: true,
            oaName: true,
          },
        },
        NotificationServiceTemplateParam: true,
      },
      ...(offset !== undefined && limit !== undefined) && {
        skip: offset,
        take: limit,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async createTemplateWithParams(
    platformId: number,
    creatorId: number,
    creatorName: string,
    data: {
      code?: string;
      name: string;
      channel: NotificationChannel;
      message: string;
      zaloOaId?: number;
      metadata?: any;
      params?: { internalKey: string; externalKey: string }[];
    },
  ) {
    const {
      code,
      name,
      channel,
      message,
      zaloOaId,
      metadata,
      params,
    } = data;

    return this.prismaService.$transaction(async (tx) => {
      const template = await tx.notificationServiceNotificationTemplate.create({
        data: {
          platformId,
          code,
          name,
          channel,
          message,
          zaloOaId,
          metadata,
          creatorId,
          creatorName,
        },
      });

      if (params && params.length > 0) {
        await tx.notificationServiceTemplateParam.createMany({
          data: params.map((param) => ({
            platformId,
            templateId: template.id,
            internalKey: param.internalKey,
            externalKey: param.externalKey,
          })),
        });
      }

      return template;
    });
  }

  async update(
    id: number,
    data: Prisma.NotificationServiceNotificationTemplateUpdateInput,
  ) {
    return this.prismaService.notificationServiceNotificationTemplate.update({
      where: { id },
      data,
    });
  }

  async updateTemplateWithParams(
    platformId: number,
    id: number,
    data: Prisma.NotificationServiceNotificationTemplateUpdateInput,
    params: { internalKey: string; externalKey: string }[],
  ) {
    return this.prismaService.$transaction(async (tx) => {
      // Update template
      const template = await tx.notificationServiceNotificationTemplate.update({
        where: { id },
        data,
      });

      // Get existing params
      const existingParams = await tx.notificationServiceTemplateParam.findMany({
        where: {
          platformId,
          templateId: id,
        },
      });

      const newParamsMap = new Map(
        params.map((p) => [p.internalKey, p]),
      );

      // 1. Deactivate params that no longer exist in new list (1 query)
      const paramsToDeactivate = existingParams
        .filter((existing) => !newParamsMap.has(existing.internalKey))
        .map((p) => p.id);
      if (paramsToDeactivate.length > 0) {
        await tx.notificationServiceTemplateParam.updateMany({
          where: {
            id: { in: paramsToDeactivate },
            platformId,
            templateId: id,
          },
          data: { isActive: false },
        });
      }

      // 2. Upsert all params in new list using unique constraint (platformId, templateId, internalKey)
      // This ensures no duplicates even with concurrent requests
      const upsertPromises = params.map((param) => tx.notificationServiceTemplateParam.upsert({
        where: {
          unique_template_param: {
            platformId,
            templateId: id,
            internalKey: param.internalKey,
          },
        },
        create: {
          platformId,
          templateId: id,
          internalKey: param.internalKey,
          externalKey: param.externalKey,
          isActive: true,
        },
        update: {
          externalKey: param.externalKey,
          isActive: true,
        },
      }));
      await Promise.all(upsertPromises);

      return template;
    });
  }

  async countTemplateParams(
    platformId: number,
    isActive?: boolean[],
    search?: string,
    templateId?: number,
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
        {
          internalKey: {
            contains: search,
            mode: Prisma.QueryMode.insensitive,
          },
        },
        {
          externalKey: {
            contains: search,
            mode: Prisma.QueryMode.insensitive,
          },
        },
      ],
    } : {};

    const conditionTemplateId = templateId ? {
      templateId,
    } : {};

    return this.prismaService.notificationServiceTemplateParam.count({
      where: {
        platformId,
        ...conditionActive,
        ...conditionSearch,
        ...conditionTemplateId,
      },
    });
  }

  async getTemplateParams(
    platformId: number,
    offset?: number,
    limit?: number,
    isActive?: boolean[],
    search?: string,
    templateId?: number,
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
        {
          internalKey: {
            contains: search,
            mode: Prisma.QueryMode.insensitive,
          },
        },
        {
          externalKey: {
            contains: search,
            mode: Prisma.QueryMode.insensitive,
          },
        },
      ],
    } : {};

    const conditionTemplateId = templateId ? {
      templateId,
    } : {};

    return this.prismaService.notificationServiceTemplateParam.findMany({
      where: {
        platformId,
        ...conditionActive,
        ...conditionSearch,
        ...conditionTemplateId,
      },
      orderBy: {
        internalKey: 'asc',
      },
      ...(offset !== undefined && limit !== undefined) && {
        skip: offset,
        take: limit,
      },
    });
  }

  async findOneTemplate(
    platformId: number,
    id: number,
  ) {
    return this.prismaService.notificationServiceNotificationTemplate.findFirst({
      where: {
        platformId,
        id,
        ...allRecordsCondition,
      },
    });
  }
}
