import { Injectable } from '@nestjs/common';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { Prisma } from '@prisma/client';

@Injectable()
export class ClinicServiceComplaintRepository {
  constructor(private readonly prismaService: PrismaService) { }

  async createComplaint(data: Prisma.ClinicServiceVisitComplaintUncheckedCreateInput) {
    return this.prismaService.clinicServiceVisitComplaint.create({ data });
  }

  async findOneByVisitIdAndBranchId(platformId: number, visitId: number, branchId: number) {
    return this.prismaService.clinicServiceVisitComplaint.findFirst({
      where: { platformId, visitId, branchId },
    });
  }

  async findOneByVisitMovementId(platformId: number, visitMovementId: number) {
    return this.prismaService.clinicServiceVisitComplaint.findFirst({
      where: { platformId, visitMovementId },
    });
  }

  async findComplaintsByVisitIdsOrVisitMovementIds(platformId: number, visitIds: number[], visitMovementIds: number[]) {
    return this.prismaService.clinicServiceVisitComplaint.findMany({
      where: {
        platformId,
        OR: [
          { visitId: { in: visitIds } },
          { visitMovementId: { in: visitMovementIds } },
        ],
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }
}
