import { Injectable } from '@nestjs/common';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { Prisma } from '@prisma/client';
import { allRecordsCondition } from '@n-utils';
import { FilterCheckupCountParams } from './dto/filter-checkup-count.dto';

@Injectable()
export class CheckupCountRepository {
  constructor(
    private readonly prismaService: PrismaService,
  ) { }

  private queryFilter(platformId: number, filter: FilterCheckupCountParams) {
    const { search, branchId } = filter;
    return this.prismaService.kysely.selectFrom('clinicServicePrioritizedCheckupCounts as counts')
      .where('counts.platformId', '=', platformId)
      .$if(!!search, (qb) => qb.where('counts.prioritizedCheckupCount', '=', Number(search)))
      .$if(!!branchId, (qb) => qb.where('counts.branchId', '=', branchId));
  }

  async findAll(platformId: number, filter: FilterCheckupCountParams) {
    const { page, pageSize, isGetAll } = filter;
    return this.queryFilter(platformId, filter)
      .selectAll('counts')
      // pagination
      .$if(!isGetAll, (qb) => qb.limit(pageSize).offset(pageSize * (page - 1)))
      .orderBy('counts.createdAt desc')
      .execute();
  }

  async count(platformId: number, filter: FilterCheckupCountParams) {
    return this.queryFilter(platformId, filter)
      .select(({ fn }) => fn.count<bigint>('counts.id').as('count'))
      .executeTakeFirstOrThrow();
  }

  async getById(platformId: number, id: number) {
    return this.prismaService.clinicServicePrioritizedCheckupCount.findFirst({
      where: { id, platformId, ...allRecordsCondition },
      include: {
        branch: true,
      },
    });
  }

  async getByCount(platformId: number, count: number, branchId?: number) {
    return this.prismaService.clinicServicePrioritizedCheckupCount.findFirst({
      where: {
        prioritizedCheckupCount: count, platformId, ...allRecordsCondition, branchId,
      },
    });
  }

  async create(data: Prisma.ClinicServicePrioritizedCheckupCountUncheckedCreateInput) {
    return this.prismaService.clinicServicePrioritizedCheckupCount.create({
      data,
    });
  }

  async update(platformId: number, id: number, data: Prisma.ClinicServicePrioritizedCheckupCountUncheckedUpdateInput) {
    return this.prismaService.clinicServicePrioritizedCheckupCount.update({
      where: { id, platformId },
      data,
    });
  }
}
