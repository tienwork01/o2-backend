import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { sql } from 'kysely';
import { VisitMovementStatus } from '@prisma/client';
import { FilterOptionStaffParams } from './dto/filter-option-staff.dto';
import { FilterQueueStaffParams } from './dto/filter-queue-staff.dto';
import { UpdateIsReceivingQueueStaffParams, UpdateIsWorkingQueueStaffParams } from './dto/update-queue-staff.dto';

@Injectable()
export class QueueStaffRepository {
  constructor(private readonly prismaService: PrismaService) { }

  async getByStaffId(platformId: number, staffId: number, branchId: number, isReceiving?: boolean) {
    return this.prismaService.clinicServiceQueueStaff.findMany({
      where: {
        platformId,
        staffId,
        ...(isReceiving !== undefined && { isReceiving }),
        queue: {
          branchId,
        },
        isActive: true,
      },
      include: {
        staffTitle: true,
      },
    });
  }

  async getByBranchAndTitle(platformId: number, filter: FilterOptionStaffParams) {
    const {
      page, pageSize, branchId, titleName,
    } = filter;
    return this.prismaService.clinicServiceQueueStaff.findMany({
      select: {
        id: true,
        staffId: true,
        staffName: true,
        staffTitle: true,
        staffTitleId: true,
        staffPhone: true,
      },
      where: {
        platformId,
        // isReceiving: true,
        queue: {
          branchId,
        },
        isActive: true,
        ...(titleName && {
          staffTitle: {
            name: {
              contains: titleName,
              mode: 'insensitive',
            },
          },
        }),
      },
      distinct: 'staffId',
      skip: (page - 1) * pageSize,
      take: pageSize,
      orderBy: {
        staffName: 'asc',
      },
    });
  }

  async countByBranchAndTitle(platformId: number, filter: FilterOptionStaffParams) {
    const { branchId, titleName } = filter;
    return this.prismaService.clinicServiceQueueStaff.groupBy({
      by: ['staffId'],
      _count: true,
      where: {
        platformId,
        // isReceiving: true,
        queue: {
          branchId,
        },
        isActive: true,
        ...(titleName && {
          staffTitle: {
            name: {
              contains: titleName,
              mode: 'insensitive',
            },
          },
        }),
      },
    });
  }

  async getByQueueAndName(platformId: number, filter: FilterQueueStaffParams) {
    const {
      page, pageSize, queueId, search,
    } = filter;
    return this.prismaService.kysely.selectFrom('clinicServiceQueueStaffs as queueStaff')
      .where('queueStaff.platformId', '=', platformId)
      .where('queueStaff.isActive', '=', true)
      // .where('queueStaff.isReceiving', '=', true)
      .$if(!!queueId, (qb) => qb.where('queueStaff.queueId', '=', queueId))
      .$if(!!search, (qb) => qb.where('queueStaff.staffName', 'ilike', `%${search}%`))
      .select(({ selectFrom }) => [
        'queueStaff.staffId',
        'queueStaff.staffName',
        'queueStaff.staffTitleId',
        'queueStaff.staffPhone',
        'queueStaff.isWorking',
        'queueStaff.isReceiving',
        selectFrom('clinicServiceVisitMovements as movement')
          .whereRef('movement.queueId', '=', 'queueStaff.queueId')
          .whereRef('movement.servedStaffId', '=', 'queueStaff.staffId')
          .where('movement.isActive', '=', true)
          .where('movement.isHidden', '=', false)
          .where(sql<string>`CAST(movement.status AS TEXT)`, 'in', [VisitMovementStatus.NOT_SERVED, VisitMovementStatus.SERVING])
          .select(({ fn }) => [
            fn.count<number>(sql<string>`distinct movement.visit_id`).as('visitCount'),
          ])
          .as('visitCount'),
      ])
      .orderBy('queueStaff.isWorking', 'desc')
      .offset((page - 1) * pageSize)
      .limit(pageSize)
      .execute();
  }

  async countByQueueAndName(platformId: number, filter: FilterQueueStaffParams) {
    const { queueId, search } = filter;
    return this.prismaService.clinicServiceQueueStaff.count({
      where: {
        platformId,
        isActive: true,
        // isReceiving: true,
        ...(queueId && { queueId }),
        ...(search && {
          staffName: {
            contains: search,
            mode: 'insensitive',
          },
        }),
      },
    });
  }

  async updateIsReceiving(platformId: number, staffId: number, param: UpdateIsReceivingQueueStaffParams) {
    const { isReceiving, branchId } = param;
    return this.prismaService.clinicServiceQueueStaff.updateMany({
      where: {
        platformId,
        staffId,
        isActive: true,
        queue: {
          branchId,
        },
      },
      data: {
        isReceiving,
      },
    });
  }

  async updateIsWorking(platformId: number, staffId: number, param: UpdateIsWorkingQueueStaffParams) {
    const { isWorking, branchId } = param;
    return this.prismaService.clinicServiceQueueStaff.updateMany({
      where: {
        platformId,
        staffId,
        isActive: true,
        queue: {
          platformId,
          branchId,
        },
      },
      data: {
        isWorking,
        isReceiving: isWorking,
      },
    });
  }

  async setStaffActiveStatus(platformId: number, staffId: number, isActive: boolean) {
    if (!isActive) {
      return this.prismaService.clinicServiceQueueStaff.updateMany({
        where: {
          platformId,
          staffId,
        },
        data: {
          isActive: false,
        },
      });
    }

    // If setting to inactive, we only update the isActive field
    const existingStaff = await this.prismaService.clinicServiceQueueStaff.findFirst({
      where: {
        platformId,
        staffId,
        isActive: false,
      },
      orderBy: {
        createdAt: 'desc',
      }
    });

    if (existingStaff) {
      return this.prismaService.clinicServiceQueueStaff.update({
        where: {
          id: existingStaff.id,
        },
        data: {
          isActive: true,
        },
      });
    }
  }
}
