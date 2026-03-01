import { TransactionHost } from '@nestjs-cls/transactional';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { Prisma } from '@prisma/client';

@Injectable()
export class RequestedStaffRepository {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
  ) { }

  // Max: 2
  async upsertMany(platformId: number, data: Prisma.ClinicServiceRequestedStaffCreateManyInput[]) {
    const upsertPromises = data.map((requestedStaff) => this.txHost.tx.clinicServiceRequestedStaff.upsert({
      include: {
        staffTitle: true,
      },
      where: {
        platformId_visitId_staffId: {
          staffId: requestedStaff.staffId,
          visitId: requestedStaff.visitId,
          platformId,
        },
      },
      create: requestedStaff,
      update: requestedStaff,
    }));

    return Promise.all(upsertPromises);
  }
}
