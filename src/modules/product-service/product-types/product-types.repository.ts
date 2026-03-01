import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { allRecordsCondition } from '@n-utils';

@Injectable()
export class ProductTypeRepository {
  constructor(
    private readonly prismaService: PrismaService,
  ) { }

  async findAll(platformId: number) {
    return this.prismaService.productServiceProductType.findMany({
      where: {
        platformId,
      },
    });
  }

  async getById(platformId: number, id: number) {
    return this.prismaService.productServiceProductType.findFirst({
      where: {
        platformId,
        id,
      },
    });
  }

  async getForTemplate(platformId: number) {
    return this.prismaService.productServiceProductType.findMany({
      where: {
        platformId,
        ...allRecordsCondition,
        name: {
          not: {
            contains: 'combo vật lý',
          },
          mode: 'insensitive',
        },
      },
      select: {
        id: true,
        name: true,
      },
    });
  }
}
