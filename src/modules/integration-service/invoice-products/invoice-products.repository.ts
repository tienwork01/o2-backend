import { Injectable } from '@nestjs/common';

import { PrismaService } from '@n-database/prisma/prisma.service';
import { PrismaReplicaService } from '@n-database/prisma/prisma-replica.service';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';

@Injectable()
export class InvoiceProductsRepository {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly prismaReplicaService: PrismaReplicaService,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
  ) { }

  async findProductLogs(platformId: number, productIds: number[]) {
    return this.prismaReplicaService.integrationServiceElectronicInvoiceProductLog.findMany({
      where: {
        platformId,
        productId: {
          in: productIds,
        },
        isActive: true,
      },
      orderBy: {
        id: 'desc',
      },
      distinct: ['productId'],
    });
  }

  async createInvoiceProductLog(platformId: number, productId: number, createdById: number, createdByName: string) {
    return this.txHost.tx.integrationServiceElectronicInvoiceProductLog.create({
      data: {
        platformId,
        productId,
        createdById,
        createdByName,
      },
    });
  }
}
