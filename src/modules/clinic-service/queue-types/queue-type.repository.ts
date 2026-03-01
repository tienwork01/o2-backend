import { Injectable } from '@nestjs/common';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { SortOrder } from '@n-constants';
import { Prisma } from '@prisma/client';
import { allRecordsCondition } from '@n-utils';
import { FilterQueueTypeDto } from './dto/filter-queue-type.dto';

@Injectable()
export class QueueTypeRepository {
  constructor(
    private readonly prismaService: PrismaService,
  ) { }

  private queryFilter(platformId: number, filter: FilterQueueTypeDto) {
    const { search, isActive } = filter;
    return this.prismaService.kysely.selectFrom('clinicServiceQueueTypes as queueTypes')
      .where('queueTypes.platformId', '=', platformId)
      .$if(isActive !== undefined, (qb) => qb.where('queueTypes.isActive', '=', isActive))
      .$if(!!search, (qb) => qb.where('queueTypes.name', 'ilike', `%${search}%`));
  }

  async findAll(platformId: number, filter: FilterQueueTypeDto) {
    const { page, pageSize } = filter;
    return this.queryFilter(platformId, filter)
      .selectAll('queueTypes')
      // pagination
      .limit(pageSize)
      .offset(pageSize * (page - 1))
      .orderBy('queueTypes.id desc')

      .execute();
  }

  async count(platformId: number, filter: FilterQueueTypeDto) {
    return this.queryFilter(platformId, filter)
      .select(({ fn }) => fn.count<bigint>('queueTypes.id').as('count'))
      .executeTakeFirstOrThrow();
  }

  async getById(platformId: number, id: number) {
    return this.prismaService.clinicServiceQueueType.findFirst({
      where: { platformId, id, ...allRecordsCondition },
    });
  }

  async getByName(platformId: number, name: string) {
    return this.prismaService.clinicServiceQueueType.findFirst({
      where: { platformId, name, ...allRecordsCondition },
    });
  }

  async findQueueByBranchForCoordinator(platformId: number, branchId: number) {
    return this.prismaService.clinicServiceQueueType.findMany({
      select: {
        id: true,
        name: true,
        index: true,
        showProductService: true,
        showPrintedStatus: true,
        showRequestedDoctor: true,
        showRequestedNursing: true,
        queues: {
          select: {
            id: true,
            name: true,
            index: true,
            isDefault: true,
            isReceiving: true,
            averageReceptionTimeWithExam: true,
            averageReceptionTimeWithoutExam: true,
            branch: true,
          },
          orderBy: {
            id: SortOrder.ASC,
          },
          where: {
            platformId,
            branchId,
            isActive: true,
          },
        },
      },
      where: {
        platformId,
      },
      orderBy: {
        id: SortOrder.ASC,
      },
    });
  }

  async createQueueType(data: Prisma.ClinicServiceQueueTypeUncheckedCreateInput) {
    return this.prismaService.clinicServiceQueueType.create({
      data,
    });
  }

  async updateQueueType(platformId: number, id: number, data: Prisma.ClinicServiceQueueTypeUncheckedUpdateInput) {
    return this.prismaService.clinicServiceQueueType.update({
      where: { id, platformId },
      data: {
        ...(data.name && {
          name: data.name,
        }),
        ...(data.showRequestedDoctor !== undefined && { showRequestedDoctor: data.showRequestedDoctor }),
        ...(data.showRequestedNursing !== undefined && { showRequestedNursing: data.showRequestedNursing }),
        ...(data.showPrintedStatus !== undefined && { showPrintedStatus: data.showPrintedStatus }),
        ...(data.showProductService !== undefined && { showProductService: data.showProductService }),
        ...(data.isActive !== undefined && { isActive: data.isActive }),
      },
    });
  }
}
