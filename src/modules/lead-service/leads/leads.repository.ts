import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { OrderByDirectionExpression, sql } from 'kysely';
import { LeadServiceLead, Prisma } from '@prisma/client';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { TransactionHost } from '@nestjs-cls/transactional';
import { jsonArrayFrom, jsonObjectFrom } from 'kysely/helpers/postgres';
import { FilterLeadDto } from './dtos/filter-lead.dto';

@Injectable()
export class LeadRepository {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
  ) { }

  private queryFilter(platformId: number, filter: FilterLeadDto) {
    return this.prismaService.kysely
      .selectFrom('leadServiceLeads as lead')
      .leftJoin('leadServiceLeadTypes as type', 'lead.typeId', 'type.id')
      .where('lead.platformId', '=', platformId)
      // Filter
      .$if(!!filter.typeIds, (qb) => {
        if (filter.typeIds.includes(0)) {
          const nonZeroTypeIds = filter.typeIds.filter((id) => id !== 0);
          return qb.where((eb) => eb.or([
            eb('lead.typeId', 'is', null),
            ...(nonZeroTypeIds.length > 0 ? [eb('lead.typeId', 'in', nonZeroTypeIds)] : []),
          ]));
        }
        return qb.where('lead.typeId', 'in', filter.typeIds);
      })
      .$if(!!filter.channels, (qb) => qb.where(sql`cast(lead.channel as text)`, 'in', filter.channels))
      .$if(!!filter.statusIds, (qb) => qb.where('lead.statusId', 'in', filter.statusIds))
      .$if(!!filter.staffAssignmentIds, (qb) => qb.where('lead.staffAssignmentId', 'in', filter.staffAssignmentIds))
      .$if(!!filter.creatorIds, (qb) => qb.where('lead.creatorId', 'in', filter.creatorIds))
      .$if(!!filter.fromFollowUpAt, (qb) => qb.where('lead.followUpAt', '>=', filter.fromFollowUpAt))
      .$if(!!filter.toFollowUpAt, (qb) => qb.where('lead.followUpAt', '<=', filter.toFollowUpAt))
      .$if(!!filter.fromCreatedAt, (qb) => qb.where('lead.createdAt', '>=', filter.fromCreatedAt))
      .$if(!!filter.toCreatedAt, (qb) => qb.where('lead.createdAt', '<=', filter.toCreatedAt))
      .$if(!!filter.statusIds, (qb) => qb.where('lead.statusId', 'in', filter.statusIds))
      .$if(!!filter.acneLevelIds, (qb) => qb.where('lead.acneLevelId', 'in', filter.acneLevelIds))
      .$if(!!filter.careChannels?.length, (qb) => qb.where((eb) => {
        const conditions = [];
        if (filter.careChannels.includes('ZALO')) {
          conditions.push(
            eb.and([
              eb('lead.zalo', 'is not', null),
              eb(sql`LENGTH(lead.zalo)`, '>', 0),
            ]),
          );
        }
        if (filter.careChannels.includes('FACEBOOK')) {
          conditions.push(
            eb.and([
              eb('lead.facebook', 'is not', null),
              eb(sql`LENGTH(lead.facebook)`, '>', 0),
            ]),
          );
        }
        return conditions.length === 1 ? conditions[0] : eb.or(conditions);
      }))
      .$if(!!filter.search, (qb) =>
        qb.where((eb) => eb.or([
          eb('lead.name', 'ilike', `%${filter.search}%`),
          eb('lead.phone', 'ilike', `%${filter.search}%`),
          ...(!Number.isNaN(Number(filter.search)) ? [eb('lead.customerId', '=', Number(filter.search))] : []),
          ...(!Number.isNaN(Number(filter.search)) ? [eb('lead.id', '=', Number(filter.search))] : []),
        ])))
      // Filter by type (NEW/OLD based on customerId frequency)
      .$if(filter.category === 'NEW', (qb) => qb.where('lead.index', '=', 1))
      .$if(filter.category === 'OLD', (qb) => qb.where('lead.index', '>', 1));
  }

  async count(platformId: number, filter: FilterLeadDto) {
    return this.queryFilter(platformId, filter)
      .select(({ fn }) => fn.count<number>('lead.id').as('count'))
      .executeTakeFirstOrThrow();
  }

  async findAll(platformId: number, filter: FilterLeadDto) {
    return this.queryFilter(platformId, filter)
      .leftJoin('leadServiceStatuses as status', 'lead.statusId', 'status.id')
      .leftJoin('leadServiceCampaigns as campaign', 'lead.campaignId', 'campaign.id')
      .leftJoin('leadServiceAcneLevels as acneLevel', 'lead.acneLevelId', 'acneLevel.id')
      .leftJoin('leadServiceReadinessStages as readinessStage', 'lead.readinessStageId', 'readinessStage.id')
      .leftJoin('leadServiceCategories as leadCategory', 'lead.leadCategoryId', 'leadCategory.id')
      .selectAll('lead')
      .select([
        'status.name as statusName',
        'status.id as statusId',
        'status.color as statusColor',
        'campaign.id as campaignId',
        'campaign.name as campaignName',
        'type.name as typeName',
        'type.id as typeId',
        'type.color as typeColor',
        'acneLevel.id as acneLevelId',
        'acneLevel.name as acneLevelName',
        'acneLevel.color as acneLevelColor',
        'readinessStage.id as readinessStageId',
        'readinessStage.name as readinessStageName',
        'lead.leadCategoryId as leadCategoryId',
        'leadCategory.name as leadCategoryName',
        'leadCategory.color as leadCategoryColor',
        'lead.sourcePageId as sourcePageId',
        (eb) => jsonObjectFrom(
          eb.selectFrom('leadServiceNotes as note')
            .selectAll('note')
            .whereRef('note.leadId', '=', 'lead.id')
            .where('note.isActive', '=', true)
            .orderBy('note.createdAt', 'desc')
            .limit(1),
        ).as('note'),
        (eb) => jsonArrayFrom(
          eb.selectFrom('leadServiceLeadOnIssueOfInterest as issueOfInterest')
            .select('issueOfInterest.categoryId')
            .whereRef('issueOfInterest.leadId', '=', 'lead.id')
            .where('issueOfInterest.isActive', '=', true),
        ).as('issueOfInterests'),
      ])
      .$if(!!filter.pageSize, (qb) => qb.limit(filter.pageSize))
      .$if(!!filter.page, (qb) => qb.offset(filter.pageSize * (filter.page - 1)))

      // Sort
      .$if(filter.sortBy === 'type' && !!filter.sortDirection, (qb) =>
        qb.orderBy('type.maxPoint', filter.sortDirection as OrderByDirectionExpression))
      .$if(filter.sortBy === 'category' && !!filter.sortDirection, (qb) =>
        qb.orderBy('leadCategory.name', filter.sortDirection as OrderByDirectionExpression))
      .$if(filter.sortBy === 'acneLevel' && !!filter.sortDirection, (qb) =>
        qb.orderBy('acneLevel.name', filter.sortDirection as OrderByDirectionExpression))
      .$if(filter.sortBy === 'followUpAt' && !!filter.sortDirection, (qb) =>
        qb.orderBy('lead.followUpAt', filter.sortDirection as OrderByDirectionExpression))
      .$if(filter.sortBy === 'createdAt' && !!filter.sortDirection, (qb) =>
        qb.orderBy('lead.createdAt', filter.sortDirection as OrderByDirectionExpression))
      .$if(!filter.sortBy && !filter.sortDirection, (qb) => qb.orderBy('lead.createdAt', 'desc'))
      .execute();
  }

  async export(platformId: number, filter: FilterLeadDto, limit: number, offset: number) {
    return this.queryFilter(platformId, filter)
      .leftJoin('leadServiceStatuses as status', 'lead.statusId', 'status.id')
      .leftJoin('leadServiceCampaigns as campaign', 'lead.campaignId', 'campaign.id')
      .leftJoin('leadServiceAcneLevels as acneLevel', 'lead.acneLevelId', 'acneLevel.id')
      .leftJoin('leadServiceReadinessStages as readinessStage', 'lead.readinessStageId', 'readinessStage.id')
      .leftJoin('leadServiceCategories as leadCategory', 'lead.leadCategoryId', 'leadCategory.id')
      .leftJoin('leadServiceCategories as sourcePage', 'lead.sourcePageId', 'sourcePage.id')
      .selectAll('lead')
      .select([
        'status.name as statusName',
        'status.id as statusId',
        'status.color as statusColor',
        'campaign.id as campaignId',
        'campaign.name as campaignName',
        'campaign.code as campaignCode',
        'type.name as typeName',
        'type.id as typeId',
        'type.color as typeColor',
        'acneLevel.name as acneLevelName',
        'acneLevel.id as acneLevelId',
        'acneLevel.color as acneLevelColor',
        'readinessStage.id as readinessStageId',
        'readinessStage.name as readinessStageName',
        'lead.leadCategoryId as leadCategoryId',
        'leadCategory.name as leadCategoryName',
        'leadCategory.color as leadCategoryColor',
        'lead.sourcePageId as sourcePageId',
        'sourcePage.name as sourcePageName',
        (eb) => jsonObjectFrom(
          eb.selectFrom('leadServiceNotes as note')
            .selectAll('note')
            .whereRef('note.leadId', '=', 'lead.id')
            .where('note.isActive', '=', true)
            .orderBy('note.createdAt', 'desc')
            .limit(1),
        ).as('note'),
        (eb) => jsonArrayFrom(
          eb.selectFrom('leadServiceLeadOnIssueOfInterest as issueOfInterest')
            .leftJoin('leadServiceCategories as issueCategory', 'issueOfInterest.categoryId', 'issueCategory.id')
            .select([
              'issueCategory.id as id',
              'issueCategory.name as name',
            ])
            .whereRef('issueOfInterest.leadId', '=', 'lead.id')
            .where('issueOfInterest.isActive', '=', true),
        ).as('issueOfInterests'),
      ])
      .$if(!!offset, (qb) => qb.offset(offset))
      .$if(!!limit, (qb) => qb.limit(limit))
      // Sort
      .$if(filter.sortBy === 'type' && !!filter.sortDirection, (qb) =>
        qb.orderBy('type.maxPoint', filter.sortDirection as OrderByDirectionExpression))
      .$if(filter.sortBy === 'category' && !!filter.sortDirection, (qb) =>
        qb.orderBy('leadCategory.name', filter.sortDirection as OrderByDirectionExpression))
      .$if(filter.sortBy === 'acneLevel' && !!filter.sortDirection, (qb) =>
        qb.orderBy('acneLevel.name', filter.sortDirection as OrderByDirectionExpression))
      .$if(filter.sortBy === 'followUpAt' && !!filter.sortDirection, (qb) =>
        qb.orderBy('lead.followUpAt', filter.sortDirection as OrderByDirectionExpression))
      .$if(filter.sortBy === 'createdAt' && !!filter.sortDirection, (qb) =>
        qb.orderBy('lead.createdAt', filter.sortDirection as OrderByDirectionExpression))
      .$if(!filter.sortBy && !filter.sortDirection, (qb) => qb.orderBy('lead.createdAt', 'desc'))
      .execute();
  }

  async create(data: Prisma.LeadServiceLeadUncheckedCreateInput) {
    return this.prismaService.leadServiceLead.create({ data });
  }

  async update(id: number, data: Prisma.LeadServiceLeadUncheckedUpdateInput) {
    return this.txHost.tx.leadServiceLead.update({
      where: { id },
      data,
    });
  }

  async updateMany(ids: number[], data: Prisma.LeadServiceLeadUncheckedUpdateInput) {
    return this.txHost.tx.leadServiceLead.updateMany({
      where: { id: { in: ids } },
      data,
    });
  }

  async findById(platformId: number, id: number, include?: Prisma.LeadServiceLeadInclude) {
    return this.txHost.tx.leadServiceLead.findUnique({ where: { platformId, id }, include });
  }

  async findByIdForUpdate(platformId: number, id: number) {
    return this.txHost.tx.$queryRawUnsafe<LeadServiceLead[]>(`
      SELECT * FROM lead_service_leads
      WHERE platform_id = ${platformId}
      AND id = ${id}
      FOR UPDATE
    `);
  }

  async getLastByCustomerId(customerId: number) {
    return this.prismaService.leadServiceLead.findFirst({
      where: { customerId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findLeadOnEvaluationMetricIndicator(platformId: number, leadId: number, indicatorId: number) {
    return this.txHost.tx.leadServiceLeadOnEvaluationMetricIndicators.findFirst({ where: { platformId, leadId, indicatorId } });
  }

  async createLeadOnEvaluationMetricIndicator(data: Prisma.LeadServiceLeadOnEvaluationMetricIndicatorsUncheckedCreateInput) {
    return this.txHost.tx.leadServiceLeadOnEvaluationMetricIndicators.create({ data });
  }

  async deleteLeadOnEvaluationMetricIndicator(platformId: number, leadId: number, indicatorId: number) {
    return this.txHost.tx.leadServiceLeadOnEvaluationMetricIndicators.deleteMany({ where: { platformId, leadId, indicatorId } });
  }

  async getAllIndicatorsByLeadId(platformId: number, leadId: number) {
    return this.txHost.tx.leadServiceLeadOnEvaluationMetricIndicators.findMany({
      where: { platformId, leadId, indicator: { isActive: true, metric: { isActive: true } } },
      include: {
        indicator: {
          select: {
            point: true,
          },
        },
      },
    });
  }

  async findForUpdate(platformId: number, page: number, pageSize: number) {
    return this.txHost.tx.$queryRawUnsafe<LeadServiceLead[]>(`
      SELECT id, point
      FROM lead_service_leads
      WHERE platform_id = ${platformId}
      ORDER BY id
      FOR UPDATE SKIP LOCKED
      OFFSET ${(page - 1) * pageSize}
      LIMIT ${pageSize}
    `);
  }

  async findForUpdateAcneLevel(platformId: number, page: number, pageSize: number) {
    return this.txHost.tx.$queryRawUnsafe<Array<{ id: number; acneScore: number }>>(`
      SELECT id, acne_score as "acneScore"
      FROM lead_service_leads
      WHERE platform_id = ${platformId}
      ORDER BY id
      FOR UPDATE SKIP LOCKED
      OFFSET ${(page - 1) * pageSize}
      LIMIT ${pageSize}
    `);
  }
  async findLeadsByIndicatorIds(platformId: number, indicatorIds: number[]) {
    return this.txHost.tx.leadServiceLeadOnEvaluationMetricIndicators.findMany({
      where: {
        platformId,
        indicatorId: { in: indicatorIds },
      },
      select: {
        leadId: true,
      },
      distinct: ['leadId'],
    });
  }
  async findLeadOnChecklistItem(platformId: number, leadId: number, checklistItemId: number) {
    return this.prismaService.leadServiceLeadOnChecklistItem.findFirst({ where: { platformId, leadId, checklistItemId } });
  }

  async createLeadOnChecklistItem(data: Prisma.LeadServiceLeadOnChecklistItemUncheckedCreateInput) {
    return this.prismaService.leadServiceLeadOnChecklistItem.create({ data });
  }

  async deleteLeadOnChecklistItem(platformId: number, id: number) {
    return this.prismaService.leadServiceLeadOnChecklistItem.deleteMany({ where: { id, platformId } });
  }

  async findByZalo(platformId: number, zalo: string, excludeId?: number) {
    const trimmedZalo = zalo?.trim();
    if (!trimmedZalo) {
      return null;
    }
    return this.prismaService.leadServiceLead.findFirst({
      where: {
        platformId,
        zalo: {
          not: null,
          equals: trimmedZalo,
        },
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
    });
  }

  async findByFacebook(platformId: number, facebook: string, excludeId?: number) {
    const trimmedFacebook = facebook?.trim();
    if (!trimmedFacebook) {
      return null;
    }
    return this.prismaService.leadServiceLead.findFirst({
      where: {
        platformId,
        facebook: {
          not: null,
          equals: trimmedFacebook,
        },
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
    });
  }
}
