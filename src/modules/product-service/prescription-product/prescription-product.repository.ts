import { Injectable } from '@nestjs/common';
import { sql } from 'kysely';

import { PrismaService } from '@n-database/prisma/prisma.service';
import { Prisma } from '@prisma/client';
import { FilterPrescriptionProductDto } from './dtos/filter-prescription-product.dto';

@Injectable()
export class PrescriptionProductRepository {
  constructor(private readonly prismaService: PrismaService) { }

  private queryFilter(platformId: number, filter: FilterPrescriptionProductDto) {
    let query = this.prismaService.kysely
      .selectFrom('productServicePrescriptionProducts as pspp')
      .innerJoin('productServiceProducts as psp', 'pspp.productId', 'psp.id');

    if (filter.productCategory === 'SERVICE') {
      query = this.prismaService.kysely
        .selectFrom('productServiceCombos as psc')
        .innerJoin('productServiceProducts as psp', 'psc.productId', 'psp.id')
        .innerJoin('productServicePrescriptionProducts as pspp', 'pspp.productId', 'psp.id');
    }

    return query
      .leftJoin('productServiceCategories as uom', 'uom.id', 'psp.uomId')
      .where('pspp.platformId', '=', platformId)
      .$if(!!filter.search, (qb) =>
        qb.where((eb) => eb.or([
          eb('psp.name', 'ilike', `%${filter.search}%`),
          eb('psp.sku', 'ilike', `%${filter.search}%`),
        ])))
      .$if(!!filter.productGroups && filter.productGroups.length > 0, (qb) => qb.where(sql`cast(psp.group as text)`, 'in', filter.productGroups))
      .$if(filter.isActive !== undefined, (qb) => qb.where('pspp.isActive', '=', filter.isActive))
      .$if(!!filter.branchIds && filter.branchIds.length > 0, (qb) =>
        qb.where('pspp.branchId', 'in', filter.branchIds))
      .$if(!!filter.productTypeIds && filter.productTypeIds.length > 0, (qb) =>
        qb.where('psp.productTypeId', 'in', filter.productTypeIds))
      .distinct();
  }

  async create(data: Prisma.ProductServicePrescriptionProductCreateInput) {
    return this.prismaService.productServicePrescriptionProduct.create({
      data,
    });
  }

  async createMany(data: Prisma.ProductServicePrescriptionProductCreateManyInput[]) {
    return this.prismaService.productServicePrescriptionProduct.createMany({
      data,
    });
  }

  async update(id: number, data: Prisma.ProductServicePrescriptionProductUpdateInput) {
    return this.prismaService.productServicePrescriptionProduct.update({
      where: { id },
      data,
    });
  }

  async findOneByBranchIdAndProductId(branchId: number, productId: number) {
    return this.prismaService.productServicePrescriptionProduct.findFirst({
      where: {
        branchId,
        productId,
        OR: [
          { isActive: true },
          { isActive: false },
        ],
      },
    });
  }

  async findOneById(id: number, platformId: number) {
    return this.prismaService.productServicePrescriptionProduct.findFirst({
      where: {
        id,
        platformId,
        OR: [
          { isActive: true },
          { isActive: false },
        ],
      },
    });
  }

  async findAll(platformId: number, filter: FilterPrescriptionProductDto) {
    return this.queryFilter(platformId, filter)
      .leftJoin('productServiceCategories as branch', 'branch.id', 'pspp.branchId')
      .selectAll('pspp')
      .select([
        'psp.id as productId',
        'psp.sku as productSku',
        'psp.name as productName',
        'uom.name as uomName',
        'uom.id as uomId',
        'branch.id as branchId',
        'branch.name as branchName',
        'branch.color as branchColor',
      ])
      .$if(!!filter.pageSize, (qb) => qb.limit(filter.pageSize))
      .$if(!!filter.page, (qb) => qb.offset(filter.pageSize * (filter.page - 1)))
      .orderBy('pspp.createdAt', 'desc')
      .orderBy('psp.name', 'asc')
      .execute();
  }

  async count(platformId: number, filter: FilterPrescriptionProductDto) {
    return this.queryFilter(platformId, filter)
      .select(({ fn }) =>
        fn.count('pspp.id').distinct().as('count'))
      .executeTakeFirstOrThrow();
  }

  async updateStatus(productId: number, isActive: boolean) {
    return this.prismaService.productServicePrescriptionProduct.updateMany({
      where: { productId },
      data: { isActive },
    });
  }

  async findAllByProductIdsAndBranchId(platformId: number, branchId: number, productIds: number[]) {
    return this.prismaService.productServicePrescriptionProduct.findMany({
      where: {
        productId: { in: productIds },
        branchId,
        platformId,
        OR: [
          { isActive: true },
          { isActive: false },
        ],
      },
    });
  }

  async updateIsActiveByProductId(productId: number, isActive: boolean) {
    return this.prismaService.productServicePrescriptionProduct.updateMany({
      where: { productId },
      data: { isActive },
    });
  }
}
