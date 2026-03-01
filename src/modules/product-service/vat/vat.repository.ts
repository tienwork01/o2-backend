import { Injectable } from '@nestjs/common';
import { Prisma, ProductServiceVat } from '@prisma/client';

import { SortOrder } from '@n-constants';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { allRecordsCondition } from '@n-utils';

@Injectable()
export class VatRepository {
  constructor(private readonly prisma: PrismaService) { }

  private readonly vatModel = this.prisma.productServiceVat;

  async create(newVatData: Prisma.ProductServiceVatCreateInput): Promise<ProductServiceVat> {
    return this.vatModel.create({
      data: newVatData,
    });
  }

  async findList(platformId: number, isActive?: boolean, limit?: number, offset?: number, search?: string): Promise<ProductServiceVat[]> {
    const query: Prisma.ProductServiceVatFindManyArgs = {
      where: {
        platformId,
        name: {
          contains: search,
          mode: Prisma.QueryMode.insensitive,
        },
        ...(isActive ? { isActive } : allRecordsCondition),

      },
    };

    if (limit) {
      query.take = limit;
    }

    if (offset) {
      query.skip = offset;
    }

    // sort by createdAt and status
    query.orderBy = [
      // { status: 'desc' },
      { createdAt: SortOrder.DESC },
    ];

    return this.vatModel.findMany(query);
  }

  async count(platformId: number, search?: string): Promise<number> {
    return this.vatModel.count({
      where: {
        platformId,
        name: {
          contains: search,
          mode: Prisma.QueryMode.insensitive,
        },
        ...allRecordsCondition,
      },
    });
  }

  async findById(platformId: number, id: number, isGetAll: boolean = true): Promise<ProductServiceVat | null> {
    let whereCondition = {
      platformId,
      id,
    };

    if (isGetAll) {
      whereCondition = { ...whereCondition, ...allRecordsCondition };
    }

    const query: Prisma.ProductServiceVatFindUniqueArgs = {
      where: whereCondition,
    };

    return this.vatModel.findUnique(query);
  }

  async update(platformId: number, id: number, updateVatData: Prisma.ProductServiceVatUpdateInput): Promise<ProductServiceVat> {
    return this.vatModel.update({
      where: { id, platformId },
      data: updateVatData,
    });
  }

  async getForTemplate(platformId: number) {
    return this.vatModel.findMany({
      where: {
        platformId,
        // ...allRecordsCondition,
      },
      select: {
        id: true,
        name: true,
      },
    });
  }

  async findByIds(platformId: number, ids: number[]) {
    return this.vatModel.findMany({
      where: {
        platformId,
        id: {
          in: ids,
        },
      },
      orderBy: {
        id: SortOrder.ASC,
      },
    });
  }
}
