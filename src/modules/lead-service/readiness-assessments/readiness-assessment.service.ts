import { Injectable } from '@nestjs/common';
import { Errors } from '@n-constants';
import { BaseException } from '@n-exceptions';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { ReadinessAssessmentRepository } from './readiness-assessment.repository';

@Injectable()
export class ReadinessAssessmentService {
  constructor(
    private readonly readinessAssessmentsRepository: ReadinessAssessmentRepository,
    private readonly prismaService: PrismaService,
  ) { }

  async findReadinessCriteriasWithAssessmentByLeadId(platformId: number, leadId: number) {
    const lead = await this.prismaService.leadServiceLead.findUnique({
      where: { platformId, id: leadId },
      include: {
        readinessStage: true,
      },
    });

    if (!lead) {
      throw new BaseException(Errors.LEAD.LEAD_NOT_FOUND);
    }

    const readinessCriterias = await this.readinessAssessmentsRepository.findReadinessCriteriasWithAssessmentByLeadId(platformId, leadId);

    return {
      lead: {
        id: lead.id,
        readinessScore: lead.readinessScore,
        readinessStage: lead.readinessStage,
      },
      readinessCriterias,
    };
  }
}
