import { Injectable } from '@nestjs/common';
import { jsonArrayFrom } from 'kysely/helpers/postgres';
import { sql } from 'kysely';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { CreateChecklistDto } from './dto/create-checklist.dto';
import { UpdateChecklistDto } from './dto/update-checklist.dto';

@Injectable()
export class ChecklistRepository {
  constructor(private readonly prisma: PrismaService) { }

  async findAll(platformId: number) {
    return this.prisma.leadServiceStatus.findMany({
      where: {
        platformId,
      },
      include: {
        checklistItems: {
          where: {
            OR: [
              { isActive: true },
              { isActive: false },
            ],
          },
          orderBy: {
            sortOrder: 'asc',
          },
        },
      },
    });
  }

  async findAllWithByLeadId(platformId: number, leadId: number) {
    return this.prisma.kysely
      .selectFrom('leadServiceStatuses as status')
      .leftJoin('leadServiceStaffManagements as staff', (join) =>
        join.onRef('staff.statusId', '=', 'status.id')
          .on('staff.leadId', '=', leadId)
          .on('staff.isActive', '=', true))
      .selectAll('status')
      .select(['staff.createdAt as staffCreatedAt'])
      .select((eb) => [
        jsonArrayFrom(
          eb.selectFrom('leadServiceChecklistItems as checklistItems')
            .selectAll('checklistItems')
            .whereRef('checklistItems.statusId', '=', 'status.id')
            .where('checklistItems.isActive', '=', true)
            .orderBy('checklistItems.sortOrder asc'),
        ).$notNull().as('checklistItems'),
      ])
      .where('status.platformId', '=', platformId)
      .where((eb) => eb.or([
        eb.exists(
          eb.selectFrom('leadServiceLeads as lead')
            .select('lead.id')
            .whereRef('lead.statusId', '=', 'status.id')
            .where('lead.id', '=', leadId)
            .where('lead.platformId', '=', platformId),
        ),
        eb.exists(
          eb.selectFrom('leadServiceStatusLogs as statusLog')
            .select('statusLog.id')
            .where((eb2) => eb2.or([
              eb2('statusLog.toStatusId', '=', eb2.ref('status.id')),
              eb2('statusLog.fromStatusId', '=', eb2.ref('status.id')),
            ]))
            .where('statusLog.leadId', '=', leadId)
            .where('statusLog.platformId', '=', platformId)
            .where('statusLog.isActive', '=', true),
        ),
      ]))
      .orderBy(sql`coalesce(staff.created_at, '1970-01-01'::timestamp) desc`)
      .orderBy('status.id desc')
      .execute();
  }

  async create(platformId: number, data: CreateChecklistDto & { statusName: string }) {
    return this.prisma.leadServiceChecklistItem.create({
      data: {
        ...data,
        platformId,
      },
    });
  }

  async deleteById(platformId: number, id: number) {
    return this.prisma.leadServiceChecklistItem.delete({
      where: { id, platformId },
    });
  }

  async findById(platformId: number, id: number) {
    return this.prisma.leadServiceChecklistItem.findUnique({
      where: {
        id,
        platformId,
        OR: [
          { isActive: true },
          { isActive: false },
        ],
      },
    });
  }

  async updateById(platformId: number, id: number, data: UpdateChecklistDto) {
    return this.prisma.leadServiceChecklistItem.update({
      where: { id, platformId },
      data,
    });
  }
}
