import { Injectable } from '@nestjs/common';
import { PrismaReplicaService } from '@n-database/prisma/prisma-replica.service';
import { PrismaService } from '@n-database/prisma/prisma.service';

@Injectable()
export class VisitCashierOrderRepository {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly prismaReplicaService: PrismaReplicaService,
  ) { }

  async updateVisitCashier(platformId: number, visitId: number, data: {
    cashierStaffId: number;
    cashierStaffName: string;
  }) {
    await this.prismaService.$transaction([
      this.prismaService.clinicServiceVisit.update({
        where: { id: visitId, platformId },
        data: {
          cashierStaffId: data.cashierStaffId,
          cashierStaffName: data.cashierStaffName,
        },
      }),
      this.prismaService.clinicServiceVisitSummary.update({
        where: { visitId },
        data: {
          cashierId: data.cashierStaffId,
          cashierName: data.cashierStaffName,
        },
      }),
    ]);
  }

  async findById(platformId: number, visitId: number) {
    const visit = await this.prismaReplicaService.clinicServiceVisit.findUnique({
      where: {
        id: visitId,
        platformId,
      },
    });

    return visit;
  }
}
