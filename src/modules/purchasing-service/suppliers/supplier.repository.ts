import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { allRecordsCondition } from '@n-utils';
import { FilterSupplierParams } from './dtos/filter-supplier.dto';

@Injectable()
export class SupplierRepository {
  constructor(
    private readonly prismaService: PrismaService,
  ) { }

  async getSuppliers(platformId: number, params: FilterSupplierParams) {
    const {
      isActive, search, page, pageSize,
    } = params;

    const isActiveCondition = isActive !== undefined ? { isActive } : { ...allRecordsCondition };

    const suppliers = await this.prismaService.purchasingServiceSupplier.findMany({
      where: {
        AND: [
          { platformId },
          {
            ...(search && {
              OR: [
                { name: { contains: search, mode: 'insensitive' } },
                { code: { contains: search, mode: 'insensitive' } },
                ...(!Number.isNaN(Number(search)) ? [{ id: { equals: Number(search) } }] : []),
              ],
            }),
          },
          { ...isActiveCondition },
        ],
      },
      include: {
        parent: true,
      },
      orderBy: {
        id: 'desc',
      },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });

    return suppliers;
  }

  async findByIds(platformId: number, ids: number[]) {
    return this.prismaService.purchasingServiceSupplier.findMany({
      where: { id: { in: ids }, platformId },
    });
  }

  async countAll(platformId: number, params: FilterSupplierParams) {
    const { isActive, search } = params;

    const isActiveCondition = isActive !== undefined ? { isActive } : { ...allRecordsCondition };

    return this.prismaService.purchasingServiceSupplier.count({
      where: {
        AND: [
          { platformId },
          {
            ...(search && {
              OR: [
                { name: { contains: search, mode: 'insensitive' } },
                { code: { contains: search, mode: 'insensitive' } },
                ...(!Number.isNaN(Number(search)) ? [{ id: { equals: Number(search) } }] : []),
              ],
            }),
          },
          { ...isActiveCondition },
        ],
      },
    });
  }

  async exportSuppliers(platformId: number, params: FilterSupplierParams) {
    const { isActive, search } = params;

    return this.prismaService.purchasingServiceSupplier.findMany({
      where: {
        platformId,
        ...(isActive !== undefined && { isActive }),
        ...(search && { name: { contains: search, mode: 'insensitive' } }),
      },
      include: {
        parent: true,
      },
    });
  }

  async updateSupplier(platformId: number, id: number, data: Prisma.PurchasingServiceSupplierUpdateInput) {
    return this.prismaService.purchasingServiceSupplier.update({
      where: { id, platformId, ...allRecordsCondition },
      data,
    });
  }

  async findById(
    platformId: number,
    id: number,
    { where, include }:
    { where: Prisma.PurchasingServiceSupplierWhereInput, include: Prisma.PurchasingServiceSupplierInclude } = { where: {}, include: {} },
  ) {
    return this.prismaService.purchasingServiceSupplier.findFirst({
      where: { platformId, id, ...where },
      include,
    });
  }

  async findByName(platformId: number, name: string) {
    return this.prismaService.purchasingServiceSupplier.findFirst({
      where: { platformId, name, ...allRecordsCondition },
    });
  }

  async findByCode(platformId: number, code: string) {
    return this.prismaService.purchasingServiceSupplier.findFirst({
      where: { platformId, code, ...allRecordsCondition },
    });
  }

  async create(data: Prisma.PurchasingServiceSupplierUncheckedCreateInput) {
    return this.prismaService.purchasingServiceSupplier.create({
      data,
    });
  }

  async update(id: number, body: Prisma.PurchasingServiceSupplierUncheckedUpdateInput) {
    return this.prismaService.purchasingServiceSupplier.update({
      where: { id, ...allRecordsCondition },
      data: body,
    });
  }

  async getForTemplate(platformId: number) {
    return this.prismaService.purchasingServiceSupplier.findMany({
      where: {
        platformId,
        isActive: true,
      },
      select: {
        id: true,
        name: true,
      },
    });
  }
}
