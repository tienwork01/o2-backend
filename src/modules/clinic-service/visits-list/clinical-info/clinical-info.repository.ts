import { Injectable } from '@nestjs/common';
import { PrismaService } from '@n-database/prisma/prisma.service';

@Injectable()
export class ClinicalInfoRepository {
  constructor(
    private readonly prismaService: PrismaService,
  ) { }

  async updateVisitClinicalProgress(platformId: number, visitId: number, values: string[]) {
    return this.prismaService.$transaction(async (tx) => {
      await tx.clinicServiceVisitSummary.update({
        where: {
          visitId,
        },
        data: {
          clinicalProgresses: values || [],
        },
      });

      await tx.clinicServiceClinicalProgress.deleteMany({
        where: { visitId, platformId },
      });
      if (values?.length > 0) {
        await tx.clinicServiceClinicalProgress.createMany({
          data: values.map((value) => ({ visitId, platformId, name: value })),
        });
      }
    });
  }

  async updateVisitClinicalStage(platformId: number, visitId: number, values: string[]) {
    return this.prismaService.$transaction(async (tx) => {
      await tx.clinicServiceVisitSummary.update({
        where: {
          visitId,
        },
        data: {
          clinicalStages: values || [],
        },
      });

      await tx.clinicServiceClinicalStage.deleteMany({
        where: { visitId, platformId },
      });

      if (values?.length > 0) {
        await tx.clinicServiceClinicalStage.createMany({
          data: values.map((value) => ({ visitId, platformId, name: value })),
        });
      }
    });
  }

  async findById(platformId: number, visitId: number) {
    return this.prismaService.clinicServiceVisit.findUnique({
      where: { id: visitId, platformId },
    });
  }
}
