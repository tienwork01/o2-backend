import { Injectable } from '@nestjs/common';
import { PrismaReplicaService } from '@n-database/prisma/prisma-replica.service';
import { allRecordsCondition } from '@n-utils';
import { Prisma } from '@prisma/client';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { FilterConsumableTypeParams } from './dto/filter-consumable-types.dto';

@Injectable()
export class ConsumableTypesRepository {
  constructor(
    private readonly prismaReplicaService: PrismaReplicaService,
    private readonly prismaService: PrismaService,
  ) { }

  async findAll(platformId: number, filter: FilterConsumableTypeParams) {
    const {
      search, isActive, page, pageSize,
    } = filter;

    return this.prismaReplicaService.productServiceConsumableType.findMany({
      where: {
        platformId,
        ...(isActive !== undefined ? { isActive } : { ...allRecordsCondition }),
        ...(search ? { name: { contains: search, mode: 'insensitive' } } : {}),
      },
      include: {
        consumerUnit: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
      ...(page && pageSize ? {
        skip: (page - 1) * pageSize,
        take: pageSize,
      } : {}),
    });
  }

  async count(platformId: number, filter: FilterConsumableTypeParams) {
    const {
      search, isActive,
    } = filter;

    return this.prismaReplicaService.productServiceConsumableType.count({
      where: {
        platformId,
        ...(isActive !== undefined ? { isActive } : { ...allRecordsCondition }),
        ...(search ? { name: { contains: search, mode: 'insensitive' } } : {}),
      },
    });
  }

  async findById(platformId: number, id: number) {
    return this.prismaReplicaService.productServiceConsumableType.findUnique({
      where: {
        platformId, id, ...allRecordsCondition,
      },
    });
  }

  async findByName(platformId: number, name: string) {
    return this.prismaReplicaService.productServiceConsumableType.findFirst({
      where: {
        platformId, name, ...allRecordsCondition,
      },
    });
  }

  async create(data: Prisma.ProductServiceConsumableTypeUncheckedCreateInput) {
    return this.prismaService.productServiceConsumableType.create({
      data,
    });
  }

  async update(platformId: number, id: number, data: Prisma.ProductServiceConsumableTypeUncheckedUpdateInput) {
    return this.prismaService.productServiceConsumableType.update({
      where: {
        platformId, id, ...allRecordsCondition,
      },
      data,
    });
  }

  async checkExistence(platformId: number, ids: number[]) {
    const count = await this.prismaReplicaService.productServiceConsumableType.count({
      where: {
        platformId, id: { in: ids },
      },
    });
    return count === ids.length;
  }
}
