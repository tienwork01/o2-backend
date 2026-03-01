import { Prisma } from '@prisma/client';
import { Injectable } from '@nestjs/common';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { TransactionHost } from '@nestjs-cls/transactional';
import { COMMON_CONSTANT } from '@n-constants';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { PrismaReplicaService } from '@n-database/prisma/prisma-replica.service';
import { FilterComplaintParams } from './dto/filter-complaint.dto';

@Injectable()
export class ComplaintsRepository {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly prismaReplicaService: PrismaReplicaService,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
  ) { }

  private buildWhereCondition(
    platformId: number,
    filter: FilterComplaintParams,
  ): Prisma.ComplaintServiceComplaintWhereInput {
    return {
      platformId,
      ...(filter?.isActive !== undefined
        ? { isActive: filter.isActive }
        : { isActive: true }),
      ...(filter.branchIds && { branchId: { in: filter.branchIds } }),
      ...(filter.levelIds && { levelId: { in: filter.levelIds } }),
      ...(filter.titleIds && { titleId: { in: filter.titleIds } }),
      ...(filter.departmentIds && { departmentId: { in: filter.departmentIds } }),
      ...(filter.staffIds && { staffId: { in: filter.staffIds } }),
      ...(filter.statusIds && { statusId: { in: filter.statusIds } }),
      ...(filter.creatorIds && (
        filter.creatorIds.includes(0)
          ? {
            OR: [
              ...(
                filter.creatorIds.filter((id) => id !== 0).length
                  ? [{ creatorId: { in: filter.creatorIds.filter((id) => id !== 0) } }]
                  : []
              ),
              { creatorId: null },
            ],
          }
          : { creatorId: { in: filter.creatorIds } }
      )),
      ...(filter.customerIds && { customerId: { in: filter.customerIds } }),
      ...(filter.scopeIds && { scopeId: { in: filter.scopeIds } }),
      ...(filter.groupTopicIds && { groupTopicId: { in: filter.groupTopicIds } }),
      ...(filter.visitIds && { visitId: { in: filter.visitIds } }),
      ...(filter.search && {
        OR: [
          { customerName: { contains: filter.search, mode: 'insensitive' } },
          { customerPhone: { contains: filter.search, mode: 'insensitive' } },
          ...(!Number.isNaN(Number(filter.search)) && Number(filter.search) <= COMMON_CONSTANT.MAX_INT32 ? [{ customerId: { equals: Number(filter.search) } }] : []),
        ],
      }),
      ...(filter.topicIds && {
        topics: {
          some: {
            topicId: { in: filter.topicIds },
          },
        },
      }),
      ...(filter.createdFrom && filter.createdTo && {
        createdAt: {
          gte: filter.createdFrom,
          lte: filter.createdTo,
        },
      }),
      ...(filter.complaintFrom && filter.complaintTo && {
        complaintDate: {
          gte: filter.complaintFrom,
          lte: filter.complaintTo,
        },
      }),
      ...(filter.type && { type: filter.type }),
    };
  }

  async createComplaint(
    data: Prisma.ComplaintServiceComplaintUncheckedCreateInput,
    images: Prisma.ComplaintServiceImageCreateManyComplaintInput[],
    topics: Prisma.ComplaintServiceTopicCreateManyComplaintInput[],
  ) {
    return this.txHost.tx.complaintServiceComplaint.create({
      data: {
        ...data,
        ...(images.length && {
          images: {
            createMany: {
              data: images,
            },
          },
        }),
        ...(topics.length && {
          topics: {
            createMany: {
              data: topics,
            },
          },
        }),
      },
      select: {
        id: true,
        customerId: true,
        customerName: true,
        customerPhone: true,
        type: true,
        rating: true,
        visitId: true,
        branch: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        level: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        title: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        contactSource: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        status: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        department: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        scope: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        groupTopic: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        staffId: true,
        staffName: true,
        staffTitle: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        processorId: true,
        processorName: true,
        processorTitle: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        issue: true,
        solution: true,
        creatorId: true,
        creatorName: true,
        creatorTitle: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        images: {
          where: { isActive: true },
          select: {
            id: true,
            url: true,
          },
        },
        createdAt: true,
        processedAt: true,
        topics: {
          where: { isActive: true },
          select: {
            topic: {
              select: {
                id: true,
                name: true,
                color: true,
              },
            },
          },
        },
      },
    });
  }

  async count(platformId: number, filter?: FilterComplaintParams): Promise<number> {
    const whereCondition = this.buildWhereCondition(platformId, filter);

    return this.prismaService.complaintServiceComplaint.count({
      where: whereCondition,
    });
  }

  async findAll(platformId: number, filter?: FilterComplaintParams) {
    const { page = 1, pageSize = 10 } = filter;

    const whereCondition = this.buildWhereCondition(platformId, filter);

    return this.prismaService.complaintServiceComplaint.findMany({
      select: {
        id: true,
        customerId: true,
        customerName: true,
        customerPhone: true,
        type: true,
        rating: true,
        visitId: true,
        branch: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        level: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        title: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        contactSource: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        status: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        department: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        scope: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        groupTopic: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        staffId: true,
        staffName: true,
        staffTitle: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        processorId: true,
        processorName: true,
        processorTitle: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        issue: true,
        solution: true,
        creatorId: true,
        creatorName: true,
        creatorTitle: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        images: {
          where: { isActive: true },
          select: {
            id: true,
            url: true,
          },
        },
        createdAt: true,
        processedAt: true,
        complaintDate: true,
        topics: {
          where: { isActive: true },
          select: {
            topic: {
              select: {
                id: true,
                name: true,
                color: true,
              },
            },
          },
        },
      },
      where: whereCondition,
      orderBy: { updatedAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
  }

  async updateComplainById(
    platformId: number,
    id: number,
    data: Prisma.ComplaintServiceComplaintUncheckedUpdateInput,
    // data: Omit<UpdateComplaintParams, 'topicIds' | 'images'>,
    images: string[],
    topics: number[],
  ) {
    await this.txHost.tx.complaintServiceTopic.updateMany({
      where: {
        platformId,
        complaintId: id,
        isActive: true,
      },
      data: { isActive: false },
    });

    await this.txHost.tx.complaintServiceImage.updateMany({
      where: {
        platformId,
        complaintId: id,
        isActive: true,
      },
      data: { isActive: false },
    });

    const updateComplaint = await this.txHost.tx.complaintServiceComplaint.update({
      where: {
        platformId,
        id,
      },
      data: {
        ...data,
        ...(images.length && {
          images: {
            createMany: {
              data: images?.map((url) => ({ platformId, url })),
            },
          },
        }),
        ...(topics.length && {
          topics: {
            createMany: {
              data: topics?.map((topicId) => ({ platformId, topicId })),
            },
          },
        }),
      },
    });

    return updateComplaint;
  }

  async findComplaintsWithoutPagination(platformId: number, filter?: FilterComplaintParams) {
    const whereCondition = this.buildWhereCondition(platformId, filter);

    return this.prismaReplicaService.complaintServiceComplaint.findMany({
      select: {
        id: true,
        customerId: true,
        customerName: true,
        customerPhone: true,
        type: true,
        rating: true,
        visitId: true,
        branch: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        level: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        title: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        contactSource: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        status: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        department: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        scope: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        groupTopic: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        staffId: true,
        staffName: true,
        staffTitle: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        processorId: true,
        processorName: true,
        processorTitle: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        issue: true,
        solution: true,
        creatorId: true,
        creatorName: true,
        creatorTitle: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        images: {
          where: { isActive: true },
          select: {
            id: true,
            url: true,
          },
        },
        createdAt: true,
        complaintDate: true,
        processedAt: true,
        topics: {
          where: { isActive: true },
          select: {
            topic: {
              select: {
                id: true,
                name: true,
                color: true,
                metadata: true,
              },
            },
          },
        },
      },
      where: whereCondition,
      orderBy: { updatedAt: 'desc' },
    });
  }

  async getTemplate(platformId: number) {
    return this.prismaService.complaintServiceComplaint.findMany({
      where: {
        platformId,
        titleId: { not: null },
        levelId: { not: null },
        statusId: { not: null },
        contactSourceId: { not: null },
        scopeId: { not: null },
        departmentId: { not: null },
        creatorId: { not: null },
      },
      select: {
        id: true,
        customerId: true,
        customerName: true,
        customerPhone: true,
        type: true,
        rating: true,
        visitId: true,
        branch: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        level: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        title: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        contactSource: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        status: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        department: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        scope: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        groupTopic: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        staffId: true,
        staffName: true,
        staffTitle: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        issue: true,
        solution: true,
        creatorId: true,
        creatorName: true,
        creatorTitle: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        images: {
          where: { isActive: true },
          select: {
            id: true,
            url: true,
          },
        },
        createdAt: true,
        processedAt: true,
        topics: {
          where: { isActive: true },
          select: {
            topic: {
              select: {
                id: true,
                name: true,
                color: true,
              },
            },
          },
        },
      },
      take: COMMON_CONSTANT.DEFAULT_LIMIT_RECORD,
    });
  }

  async deleteComplaintById(platformId: number, id: number) {
    return this.prismaService.complaintServiceComplaint.update({
      where: {
        platformId,
        id,
      },
      data: {
        isActive: false,
      },
    });
  }

  async findOneById(platformId: number, id: number) {
    return this.prismaService.complaintServiceComplaint.findFirst({
      where: {
        platformId,
        id,
      },
      select: {
        id: true,
        customerId: true,
        customerName: true,
        customerPhone: true,
        type: true,
        rating: true,
        visitId: true,
        branch: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        level: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        title: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        contactSource: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        status: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        department: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        scope: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        groupTopic: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        staffId: true,
        staffName: true,
        staffTitle: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        processorId: true,
        processorName: true,
        processorTitle: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        issue: true,
        solution: true,
        creatorId: true,
        creatorName: true,
        creatorTitle: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        images: {
          where: { isActive: true },
          select: {
            id: true,
            url: true,
          },
        },
        createdAt: true,
        processedAt: true,
        complaintDate: true,
        topics: {
          where: { isActive: true },
          select: {
            topic: {
              select: {
                id: true,
                name: true,
                color: true,
                metadata: true,
              },
            },
          },
        },
      },
    });
  }

  async getListComplaintByVisitIds(platformId: number, visitIds: number[]) {
    const whereCondition = this.buildWhereCondition(platformId, { visitIds });

    return this.prismaService.complaintServiceComplaint.findMany({
      select: {
        id: true,
        visitId: true,
        status: {
          select: {
            id: true,
            name: true,
          },
        },
        createdAt: true,
        rating: true,
        topics: {
          where: { isActive: true },
          select: {
            topic: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
      where: whereCondition,
      orderBy: { createdAt: 'desc' },
    });
  }
}
