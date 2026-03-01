import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { sql } from 'kysely';
import { allRecordsCondition } from '@n-utils';

@Injectable()
export class AcneAssessmentRepository {
  constructor(private readonly prisma: PrismaService) { }

  async findByLeadAndLocation(
    platformId: number,
    leadId: number,
    acneLocationId: number,
  ) {
    return this.prisma.leadServiceLeadAcneAssessment.findFirst({
      where: {
        platformId,
        leadId,
        acneLocationId,
        ...allRecordsCondition,
      },
    });
  }

  async create(data: Prisma.LeadServiceLeadAcneAssessmentUncheckedCreateInput) {
    return this.prisma.leadServiceLeadAcneAssessment.create({
      data,
    });
  }

  async update(
    platformId: number,
    id: number,
    data: Prisma.LeadServiceLeadAcneAssessmentUncheckedUpdateInput,
  ) {
    return this.prisma.leadServiceLeadAcneAssessment.update({
      where: { id, platformId },
      data,
    });
  }

  async findAcneLocationsWithAssessmentByLeadId(platformId: number, leadId: number) {
    return this.prisma.kysely
      .selectFrom('leadServiceAcneLocations as acneLocation')
      .leftJoin('leadServiceLeadAcneAssessments as acneAssessment', (join) =>
        join.onRef('acneAssessment.acneLocationId', '=', 'acneLocation.id')
          .on('acneAssessment.leadId', '=', leadId)
          .on('acneAssessment.isActive', '=', true))
      .leftJoin('leadServiceLesions as lesion', (join) =>
        join.onRef('lesion.id', '=', 'acneAssessment.lesionId')
          .on('lesion.isActive', '=', true))
      .select([
        'acneLocation.id as acneLocationId',
        'acneLocation.name as acneLocationName',
        'acneLocation.weight as acneLocationWeight',
        'lesion.id as lesionId',
        'lesion.name as lesionName',
        'lesion.score as lesionScore',
      ])
      .where('acneLocation.platformId', '=', platformId)
      .where('acneLocation.isActive', '=', true)
      .orderBy('acneLocation.createdAt', 'desc')
      .execute();
  }

  async calculateAcneScore(platformId: number, leadId: number) {
    const result = await this.prisma.kysely
      .selectFrom('leadServiceLeadAcneAssessments as assessment')
      .innerJoin('leadServiceAcneLocations as location', 'assessment.acneLocationId', 'location.id')
      .innerJoin('leadServiceLesions as lesion', 'assessment.lesionId', 'lesion.id')
      .select([
        sql<number>`COALESCE(SUM(location.weight * lesion.score), 0)`.as('acneScore'),
      ])
      .where('assessment.platformId', '=', platformId)
      .where('assessment.leadId', '=', leadId)
      .where('assessment.isActive', '=', true)
      .where('location.isActive', '=', true)
      .where('lesion.isActive', '=', true)
      .executeTakeFirstOrThrow();

    return Number(result.acneScore);
  }
}
