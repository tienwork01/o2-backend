import { Injectable } from '@nestjs/common';
import { Errors } from '@n-constants';
import { BaseException } from '@n-exceptions';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { AcneAssessmentRepository } from './acne-assessment.repository';

@Injectable()
export class AcneAssessmentService {
  constructor(
    private readonly acneAssessmentsRepository: AcneAssessmentRepository,
    private readonly prismaService: PrismaService,
  ) { }

  async findAcneLocationsWithAssessmentByLeadId(platformId: number, leadId: number) {
    const lead = await this.prismaService.leadServiceLead.findUnique({
      where: { platformId, id: leadId },
      include: { acneLevel: true },
    });

    if (!lead) {
      throw new BaseException(Errors.LEAD.LEAD_NOT_FOUND);
    }

    const acneLocations = await this.acneAssessmentsRepository.findAcneLocationsWithAssessmentByLeadId(platformId, leadId);

    return {
      lead: {
        id: lead.id,
        acneScore: lead.acneScore,
        acneLevel: lead.acneLevel,
      },
      acneLocations,
    };
  }
}
