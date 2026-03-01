import { PrismaService } from '@n-database/prisma/prisma.service';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { Injectable } from '@nestjs/common';
import { Prisma, ServiceUsage } from '@prisma/client';
import { FilterServiceUsageParams } from './dto/filter-service-usage.dto';

@Injectable()
export class ServiceUsageRepository {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
  ) { }

  async findAll(platformId: number, filter: FilterServiceUsageParams) {
    const { visitId, statuses, type } = filter;
    return this.prismaService.clinicServiceServiceUsage.findMany({
      where: {
        platformId,
        ...(visitId !== undefined && { visitId }),
        ...(statuses.length && { status: { in: statuses } }),
        ...(type === 'combo' && {
          product: {
            comboId: { not: null },
          },
        }),
        ...(type === 'single' && {
          product: {
            comboId: null,
          },
        }),
      },
      include: {
        product: true,
        title: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async create(data: Prisma.ClinicServiceServiceUsageUncheckedCreateInput) {
    return this.prismaService.clinicServiceServiceUsage.create({
      data,
    });
  }

  async getById(platformId: number, id: number) {
    return this.prismaService.clinicServiceServiceUsage.findFirst({
      where: {
        platformId,
        id,
      },
    });
  }

  async getByProductIdAndStatus(platformId: number, productId: number, status: ServiceUsage) {
    return this.prismaService.clinicServiceServiceUsage.findFirst({
      where: {
        platformId,
        productId,
        status,
      },
    });
  }

  async getDoingServiceByVisitIdAndProductId(platformId: number, visitId: number, productId: number) {
    return this.prismaService.clinicServiceServiceUsage.findFirst({
      where: {
        platformId,
        visitId,
        productId,
        status: ServiceUsage.DOING,
      },
      include: {
        product: true,
      },
    });
  }

  async complete(platformId: number, id: number) {
    return this.txHost.withTransaction(async () => {
      const usage = await this.prismaService.clinicServiceServiceUsage.update({
        where: { id, platformId },
        data: {
          status: ServiceUsage.DONE,
        },
      });

      await this.prismaService.clinicServiceServiceWallet.update({
        where: {
          id: usage.productId,
          availableQuantity: { gte: usage.quantity },
        },
        data: {
          availableQuantity: {
            decrement: usage.quantity,
          },
        },
      });

      return usage;
    });
  }

  async cancel(platformId: number, id: number) {
    return this.prismaService.clinicServiceServiceUsage.update({
      where: { id, platformId },
      data: {
        status: ServiceUsage.CANCELED,
      },
    });
  }

  async update(platformId: number, id: number, data: Prisma.ClinicServiceServiceUsageUncheckedUpdateInput) {
    return this.prismaService.clinicServiceServiceUsage.update({
      where: {
        id,
        platformId,
      },
      data,
    });
  }
}
