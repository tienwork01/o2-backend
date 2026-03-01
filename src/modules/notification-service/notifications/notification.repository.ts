import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import {
  NotificationStatus,
  Prisma,
} from '@prisma/client';
import { sql } from 'kysely';
import { FilterNotificationDto, FilterNotificationDtoV2 } from './dto/filter-notification.dto';

@Injectable()
export class NotificationRepository {
  constructor(
    private readonly prismaService: PrismaService,
  ) { }

  private queryFilter(platformId: number, filter: FilterNotificationDto) {
    const { customerIds, statuses, phones } = filter;

    return this.prismaService.kysely
      .selectFrom('notificationServiceNotifications as nsn')
      .where('nsn.platformId', '=', platformId)
      .where('nsn.isActive', '=', true)
      .$if(!!customerIds?.length || !!phones?.length, (qb) =>
        qb.where((eb) => {
          const conditions = eb.or([
            ...(customerIds?.length ? [eb('nsn.receiverId', 'in', customerIds)] : []),
            ...(phones?.length ? [eb('nsn.receiverPhone', 'in', phones)] : []),
          ]);
          return conditions;
        }))
      .$if(!!statuses && statuses.length > 0, (qb) => qb.where('nsn.status', 'in', statuses));
  }

  private queryFilterV2(platformId: number, filter: FilterNotificationDtoV2) {
    const { customerIds, statuses, phones, channels, startDate, endDate, search } = filter;
    const searchAsNumber = search && !Number.isNaN(Number(search)) ? Number(search) : null;

    return this.prismaService.kysely
      .selectFrom('notificationServiceNotifications as nsn')
      .leftJoin(
        'notificationServiceNotificationTemplates as nsnt',
        (join) => join.on(sql`"nsn"."templateId" = "nsnt"."id"`),
      )
      .where('nsn.platformId', '=', platformId)
      .where('nsn.isActive', '=', true)
      .$if(!!customerIds?.length, (qb) =>
        qb.where('nsn.receiverId', 'in', customerIds))
      .$if(!!phones?.length, (qb) =>
        qb.where('nsn.receiverPhone', 'in', phones))
      .$if(!!statuses && statuses.length > 0, (qb) =>
        qb.where(sql<boolean>`"nsn"."status"::text IN (${sql.join(statuses.map(s => sql`${s}`), sql`, `)})`))
      .$if(!!channels && channels.length > 0, (qb) =>
        qb.where(sql<boolean>`"nsnt"."channel"::text IN (${sql.join(channels.map(c => sql`${c}`), sql`, `)})`))
      .$if(!!startDate, (qb) => qb.where('nsn.createdAt', '>=', startDate))
      .$if(!!endDate, (qb) => qb.where('nsn.createdAt', '<=', endDate))
      .$if(!!search && !searchAsNumber, (qb) =>
        qb.where(sql<boolean>`"nsnt"."name" ILIKE ${`%${search}%`}`))
      .$if(!!search && !!searchAsNumber, (qb) =>
        qb.where(sql<boolean>`("nsnt"."name" ILIKE ${`%${search}%`} OR "nsn"."receiver_id" = ${searchAsNumber})`));
  }

  async findByReferenceCode(platformId: number, referenceCode: string) {
    return this.prismaService.notificationServiceNotification.findFirst({
      where: {
        platformId,
        referenceCode,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async findById(id: number) {
    return this.prismaService.notificationServiceNotification.findUnique({
      where: { id },
    });
  }

  async create(
    data: Prisma.NotificationServiceNotificationUncheckedCreateInput,
  ) {
    return this.prismaService.notificationServiceNotification.create({
      data,
    });
  }

  async updateNotificationStatus(id: number, status: NotificationStatus) {
    if (!id) return;

    return this.prismaService.notificationServiceNotification.update({
      where: { id },
      data: {
        status,
      },
    });
  }

  async count(platformId: number, filter: FilterNotificationDto) {
    return this.queryFilter(platformId, filter)
      .select(({ fn }) => fn.count<bigint>('nsn.id').as('count'))
      .executeTakeFirstOrThrow();
  }

  async findList(platformId: number, filter: FilterNotificationDto, limit: number, offset: number) {
    return this.queryFilter(platformId, filter)
      .leftJoin('notificationServiceCategories as senderTitle', 'nsn.senderTitleId', 'senderTitle.id')
      .leftJoin(
        'notificationServiceNotificationTemplates as nsnt',
        (join) => join.on(sql`"nsn"."templateId" = "nsnt"."id"`),
      )
      .$if(!!limit, (qb) => qb.limit(limit))
      .$if(!!offset, (qb) => qb.offset(offset))
      .orderBy('nsn.createdAt', 'desc')
      .selectAll('nsn')
      .select([
        'nsnt.channel',
        'senderTitle.name as senderTitleName',
      ])
      .execute();
  }

  async countV2(platformId: number, filter: FilterNotificationDtoV2) {
    return this.queryFilterV2(platformId, filter)
      .select(({ fn }) => fn.count<bigint>('nsn.id').as('count'))
      .executeTakeFirstOrThrow();
  }

  async findListV2(platformId: number, filter: FilterNotificationDtoV2, limit: number, offset: number) {
    return this.queryFilterV2(platformId, filter)
      .leftJoin('notificationServiceCategories as senderTitle', 'nsn.senderTitleId', 'senderTitle.id')
      .$if(!!limit, (qb) => qb.limit(limit))
      .$if(!!offset, (qb) => qb.offset(offset))
      .orderBy('nsn.createdAt', 'desc')
      .selectAll('nsn')
      .select([
        'nsnt.channel',
        'nsnt.name',
        'senderTitle.name as senderTitleName',
      ])
      .execute();
  }

  async getLastNotificationChannelsByAppointmentIds(platformId: number, appointmentIds: number[]) {
    return this.prismaService.kysely
      .with('rankedNotifications', (db) =>
        db.selectFrom('notificationServiceNotifications as nsn')
          .leftJoin(
            'notificationServiceNotificationTemplates as nsnt',
            (join) => join.on(sql`"nsn"."templateId" = "nsnt"."id"`),
          )
          .where('nsn.platformId', '=', platformId)
          .where('nsn.isActive', '=', true)
          .where('nsn.appointmentId', 'in', appointmentIds)
          .select([
            'nsn.appointmentId',
            'nsnt.channel',
            'nsn.createdAt',
            sql`ROW_NUMBER() OVER (PARTITION BY "nsn"."appointment_id" ORDER BY "nsn"."created_at" DESC)`.as('rn'),
          ]))
      .selectFrom('rankedNotifications')
      .where('rn', '=', 1)
      .select([
        'appointmentId',
        'channel',
      ])
      .execute();
  }
}
