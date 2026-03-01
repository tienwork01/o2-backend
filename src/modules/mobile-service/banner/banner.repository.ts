import { Injectable } from '@nestjs/common';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { Prisma } from '@prisma/client';
import { FilterBannerImageDto } from './dtos/filter-banner.dto';

@Injectable()
export class BannerRepository {
  constructor(private readonly prisma: PrismaService) { }

  async findAll(platformId: number, filter: FilterBannerImageDto) {
    return this.prisma.kysely
      .selectFrom('mobileServiceBannerImages as msbi')
      .where('msbi.platformId', '=', platformId)
      .where('msbi.isActive', '=', true)
      .selectAll('msbi')
      .$if(!!filter.pageSize, (qb) => qb.limit(filter.pageSize))
      .$if(!!filter.page, (qb) => qb.offset(filter.pageSize * (filter.page - 1)))
      .execute();
  }

  async count(platformId: number, filter: FilterBannerImageDto) {
    return this.prisma.kysely
      .selectFrom('mobileServiceBannerImages as msbi')
      .where('msbi.platformId', '=', platformId)
      .where('msbi.isActive', '=', true)
      .select(({ fn }) => fn.count('msbi.id').as('count'))
      .executeTakeFirstOrThrow();
  }

  async create(data: Prisma.MobileServiceBannerImageUncheckedCreateInput) {
    return this.prisma.mobileServiceBannerImage.create({
      data,
    });
  }
}
