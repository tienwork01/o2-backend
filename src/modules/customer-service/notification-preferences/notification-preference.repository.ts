import { Injectable } from '@nestjs/common';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { Prisma } from '@prisma/client';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';

@Injectable()
export class NotificationPreferenceRepository {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
  ) { }

  createMany(data: Prisma.CustomerServiceNotificationPreferenceCreateManyInput[]) {
    return this.txHost.tx.customerServiceNotificationPreference.createMany({
      data,
    });
  }

  deleteMany(where: Prisma.CustomerServiceNotificationPreferenceWhereInput) {
    return this.txHost.tx.customerServiceNotificationPreference.deleteMany({
      where,
    });
  }
}
