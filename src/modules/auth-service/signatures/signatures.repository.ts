import { PrismaService } from '@n-database/prisma/prisma.service';
import { allRecordsCondition } from '@n-utils';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { Injectable } from '@nestjs/common';
import {
  Prisma,
} from '@prisma/client';

@Injectable()
export class SignaturesRepository {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
  ) { }

  async create(data: Prisma.AuthServiceSignatureUncheckedCreateInput) {
    return this.txHost.tx.authServiceSignature.create({
      data,
    });
  }

  async findMany(platformId: number, userId: number) {
    return this.prismaService.authServiceSignature.findMany({
      where: { platformId, userId, ...allRecordsCondition },
      select: {
        id: true,
        createdAt: true,
        expiredAt: true,
        isActive: true,
      },
      orderBy: {
        id: 'desc',
      },
    });
  }

  async findById(platformId: number, id: number) {
    return this.prismaService.authServiceSignature.findFirst({
      where: { platformId, id, ...allRecordsCondition },
    });
  }

  async findActiveSignature(platformId: number, userId: number) {
    return this.prismaService.authServiceSignature.findFirst({
      where: { platformId, userId, isActive: true },
      orderBy: {
        id: 'desc',
      },
    });
  }

  async updateMany(platformId: number, userId: number, data: Prisma.AuthServiceSignatureUncheckedUpdateInput) {
    return this.txHost.tx.authServiceSignature.updateMany({
      where: { platformId, userId },
      data,
    });
  }

  async update(platformId: number, id: number, data: Prisma.AuthServiceSignatureUncheckedUpdateInput) {
    return this.txHost.tx.authServiceSignature.update({
      where: { platformId, id },
      data,
    });
  }
}
