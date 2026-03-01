import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { sql } from 'kysely';
import { allRecordsCondition } from '@n-utils';

@Injectable()
export class ReadinessAssessmentRepository {
  constructor(private readonly prisma: PrismaService) { }

  async findByLeadAndCriteria(
    platformId: number,
    leadId: number,
    readinessCriteriaId: number,
  ) {
    return this.prisma.leadServiceLeadReadinessAssessment.findFirst({
      where: {
        platformId,
        leadId,
        readinessCriteriaId,
        ...allRecordsCondition,
      },
    });
  }

  async create(data: Prisma.LeadServiceLeadReadinessAssessmentUncheckedCreateInput) {
    return this.prisma.leadServiceLeadReadinessAssessment.create({
      data,
    });
  }

  async update(
    platformId: number,
    id: number,
    data: Prisma.LeadServiceLeadReadinessAssessmentUncheckedUpdateInput,
  ) {
    return this.prisma.leadServiceLeadReadinessAssessment.update({
      where: { id, platformId },
      data,
    });
  }

  async findReadinessCriteriasWithAssessmentByLeadId(platformId: number, leadId: number) {
    return this.prisma.kysely
      .selectFrom('leadServiceReadinessCriterias as criteria')
      .leftJoin('leadServiceLeadReadinessAssessments as assessment', (join) =>
        join.onRef('assessment.readinessCriteriaId', '=', 'criteria.id')
          .on('assessment.leadId', '=', leadId)
          .on('assessment.isActive', '=', true))
      .leftJoin('leadServiceReadinessLevels as level', (join) =>
        join.onRef('level.id', '=', 'assessment.readinessLevelId')
          .on('level.isActive', '=', true))
      .select([
        'criteria.id as readinessCriteriaId',
        'criteria.name as readinessCriteriaName',
        'level.id as readinessLevelId',
        'level.name as readinessLevelName',
        'level.score as readinessLevelScore',
      ])
      .where('criteria.platformId', '=', platformId)
      .where('criteria.isActive', '=', true)
      .orderBy('criteria.createdAt', 'desc')
      .execute();
  }

  async calculateReadinessScore(platformId: number, leadId: number) {
    const result = await this.prisma.kysely
      .selectFrom('leadServiceLeadReadinessAssessments as assessment')
      .innerJoin('leadServiceReadinessLevels as level', 'assessment.readinessLevelId', 'level.id')
      .select([
        sql<number>`COALESCE(SUM(level.score), 0)`.as('readinessScore'),
      ])
      .where('assessment.platformId', '=', platformId)
      .where('assessment.leadId', '=', leadId)
      .where('assessment.isActive', '=', true)
      .where('level.isActive', '=', true)
      .executeTakeFirstOrThrow();

    return Number(result.readinessScore);
  }
}
