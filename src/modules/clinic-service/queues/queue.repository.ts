import { SortOrder } from '@n-constants';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { allRecordsCondition } from '@n-utils';
import { Injectable } from '@nestjs/common';
import { Prisma, VisitMovementStatus } from '@prisma/client';
import { CreateQueueStaffParams } from '../queue-staffs/dto/create-queue-staff.dto';
import { UpdateQueueStaffParams } from '../queue-staffs/dto/update-queue-staff.dto';
import { FilterQueueParams } from './dto/filter-queue.dto';

@Injectable()
export class QueueRepository {
  constructor(private readonly prismaService: PrismaService) { }

  private queryFilter(platformId: number, filter: FilterQueueParams) {
    const {
      search, branchId, isReceiving, isActive,
    } = filter;
    return this.prismaService.kysely.selectFrom('clinicServiceQueues as queues')
      .where('queues.platformId', '=', platformId)
      .$if(!!branchId, (qb) => qb.where('queues.branchId', '=', branchId))
      .$if(!!search, (qb) => qb.where('queues.name', 'ilike', `%${search}%`))
      .$if(isActive !== undefined, (qb) => qb.where('queues.isActive', '=', isActive))
      .$if(isReceiving !== undefined, (qb) => qb.where('queues.isReceiving', '=', isReceiving));
  }

  async findAll(platformId: number, filter: FilterQueueParams) {
    const { page, pageSize, isGetAll } = filter;
    return this.queryFilter(platformId, filter)
      .leftJoin('clinicServiceCategories as branch', 'branch.id', 'queues.branchId')
      .leftJoin('clinicServiceQueueTypes as queueType', 'queueType.id', 'queues.typeId')
      .selectAll('queues')
      .select(['branch.id as branchId', 'branch.color as branchColor', 'branch.name as branchName'])
      .select(['queueType.id as queueTypeId', 'queueType.name as queueTypeName'])
      // pagination
      .$if(!isGetAll, (qb) => qb.limit(pageSize).offset(pageSize * (page - 1)))
      // sort
      .orderBy('queues.id desc')
      .execute();
  }

  async count(platformId: number, filter: FilterQueueParams) {
    return this.queryFilter(platformId, filter)
      .select(({ fn }) => fn.count<bigint>('queues.id').as('count'))
      .executeTakeFirstOrThrow();
  }

  async getDefaultQueue(platformId: number, branchId: number) {
    return this.prismaService.clinicServiceQueue.findFirst({
      where: {
        platformId,
        branchId,
        isDefault: true,
      },
    });
  }

  async findQueueByBranchForCoordinator(platformId: number, branchId: number) {
    return this.prismaService.clinicServiceQueue.findMany({
      select: {
        id: true,
        name: true,
        index: true,
        isDefault: true,
      },
      where: {
        platformId,
        branchId,
      },
      orderBy: {
        index: SortOrder.ASC,
      },
    });
  }

  async getById(platformId: number, id: number) {
    return this.prismaService.clinicServiceQueue.findFirst({
      where: {
        platformId,
        id,
      },
    });
  }

  async getByIdAllCondition(platformId: number, id: number) {
    return this.prismaService.clinicServiceQueue.findFirst({
      where: {
        platformId,
        id,
        ...allRecordsCondition,
      },
    });
  }

  async getByNameAndBranch(platformId: number, name: string, branchId: number) {
    return this.prismaService.clinicServiceQueue.findFirst({
      where: {
        platformId,
        name,
        branchId,
        ...allRecordsCondition,
      },
    });
  }

  async getByIdWithStaff(platformId: number, id: number) {
    return this.prismaService.clinicServiceQueue.findFirst({
      where: { platformId, id, ...allRecordsCondition },
      include: {
        branch: true,
        type: true,
        queueStaffs: {
          include: {
            staffTitle: true,
          },
          where: {
            isActive: true,
          },
        },
      },
    });
  }

  async createQueue(
    data: Prisma.ClinicServiceQueueUncheckedCreateInput,
    staffs: CreateQueueStaffParams[],
  ): Promise<Prisma.ClinicServiceQueueGetPayload<{}>> {
    return this.prismaService.clinicServiceQueue.create({
      data:
      {
        ...data,
        ...(staffs && {
          queueStaffs: {
            createMany: {
              data: staffs.map((staff) => ({
                ...staff,
                platformId: data.platformId,
              })),
            },
          },
        }),
      },
    });
  }

  async updateQueue(
    platformId: number,
    id: number,
    data: Prisma.ClinicServiceQueueUncheckedUpdateWithoutQueueStaffsInput,
    queueStaffs: UpdateQueueStaffParams[],
  ): Promise<Prisma.ClinicServiceQueueGetPayload<{}>> {
    return this.prismaService.$transaction(async (trx) => {
      const updatedQueue = await trx.clinicServiceQueue.update({
        where: { id, platformId },
        data: {
          ...(data.name && {
            name: data.name,
          }),
          ...(data.typeId && { typeId: data.typeId }),
          ...(data.isDefault !== undefined && { isDefault: data.isDefault }),
          ...(data.isActive !== undefined && { isActive: data.isActive }),
          ...(data.averageReceptionTimeWithExam !== undefined && { averageReceptionTimeWithExam: data.averageReceptionTimeWithExam }),
          ...(data.averageReceptionTimeWithoutExam !== undefined && { averageReceptionTimeWithoutExam: data.averageReceptionTimeWithoutExam }),
          ...(data.maxWaitingTime !== undefined && { maxWaitingTime: data.maxWaitingTime }),
          ...(data.queueRules !== undefined && { queueRules: data.queueRules }),
        },
      });

      if (queueStaffs && Array.isArray(queueStaffs)) {
        const currentStaffs = await trx.clinicServiceQueueStaff.findMany({
          where: {
            queueId: id,
            isActive: true,
          },
        });

        const incomingStaffIds = queueStaffs.map((s) => s.staffId);
        const currentStaffIds = currentStaffs.map((s) => s.staffId);

        const staffToDeactivate = currentStaffs.filter(
          (s) => !incomingStaffIds.includes(s.staffId),
        );

        const staffToCreate = queueStaffs.filter(
          (s) => !currentStaffIds.includes(s.staffId),
        );

        if (staffToDeactivate.length > 0) {
          await trx.clinicServiceQueueStaff.updateMany({
            where: {
              queueId: id,
              staffId: { in: staffToDeactivate.map((i) => i.staffId) },
              isActive: true,
            },
            data: {
              isActive: false,
            },
          });
        }

        // Create new staffs
        if (staffToCreate.length > 0) {
          const newStaffData = staffToCreate.map((staff) => ({
            ...staff,
            platformId,
            queueId: id,
            isActive: true,
          }));

          await trx.clinicServiceQueueStaff.createMany({
            data: newStaffData,
          });
        }
      }

      if (data.isDefault) {
        await trx.clinicServiceQueue.updateMany({
          where: {
            platformId,
            branchId: updatedQueue.branchId,
            NOT: {
              id,
            },
          },
          data: {
            isDefault: false,
          },
        });
      }

      return updatedQueue;
    });
  }

  async getByBranchId(platformId: number, branchId: number) {
    return this.prismaService.clinicServiceQueue.findMany({
      where: {
        platformId,
        branchId,
      },
    });
  }

  async getMyQueue(platformId: number, staffId: number, branchId: number) {
    return this.prismaService.clinicServiceQueue.findMany({
      where: {
        platformId,
        branchId,
        queueStaffs: {
          some: {
            staffId,
            isActive: true,
          },
        },
      },
      select: {
        id: true,
        name: true,
        index: true,
        isDefault: true,
        type: true,
        visitMovements: {
          select: {
            id: true,
            servedStaffId: true,
            servedStaffName: true,
            servedStaffPhone: true,
            createdAt: true,
            isPrinted: true,
            status: true,
            visit: {
              select: {
                id: true,
                index: true,
                customerId: true,
                customerName: true,
                customerPhone: true,
                referenceCode: true,
                appointmentStatus: true,
                appointmentNote: true,
                productService: true,
                checkupCount: true,
                createdAt: true,
              },
            },
          },
          where: {
            isHidden: false,
            platformId,
            isActive: true,
            status: { in: [VisitMovementStatus.SERVING, VisitMovementStatus.NOT_SERVED] },
            // OR: [
            //   {
            //     status: { in: [VisitMovementStatus.SERVING, VisitMovementStatus.NOT_SERVED] },
            //     servedStaffId: staffId,
            //   },
            //   {
            //     status: VisitMovementStatus.NOT_SERVED,
            //     servedStaffId: null,
            //   },
            // ],
          },
          orderBy: {
            createdAt: SortOrder.ASC,
          },
        },
      },
    });
  }

  async getMyQueueByQueueId(platformId: number, staffId: number, queueId: number, search?: string) {
    return this.prismaService.clinicServiceQueue.findMany({
      where: {
        platformId,
        id: queueId,
        queueStaffs: {
          some: {
            staffId,
            isActive: true,
          },
        },
      },
      select: {
        id: true,
        name: true,
        index: true,
        isDefault: true,
        type: true,
        visitMovements: {
          select: {
            id: true,
            servedStaffId: true,
            servedStaffName: true,
            servedStaffPhone: true,
            createdAt: true,
            isPrinted: true,
            status: true,
            visit: {
              select: {
                id: true,
                index: true,
                customerId: true,
                customerName: true,
                customerPhone: true,
                referenceCode: true,
                appointmentStatus: true,
                appointmentNote: true,
                productService: true,
                checkupCount: true,
                createdAt: true,
              },
            },
          },
          where: {
            isHidden: false,
            platformId,
            isActive: true,
            status: { in: [VisitMovementStatus.SERVING, VisitMovementStatus.NOT_SERVED] },
            ...(search && {
              visit: {
                OR: [
                  {
                    customerName: { contains: search, mode: 'insensitive' },
                  },
                  {
                    customerPhone: { contains: search, mode: 'insensitive' },
                  },
                ],
              },
            }),
          },
          orderBy: {
            createdAt: SortOrder.ASC,
          },
        },
      },
    });
  }

  async toggle(platformId: number, id: number, isReceiving: boolean) {
    return this.prismaService.clinicServiceQueue.update({
      data: { isReceiving },
      where: { platformId, id, isActive: true },
      select: {
        id: true,
        name: true,
        branchId: true,
        isReceiving: true,
      },
    });
  }

  async getByIds(platformId: number, ids: number[]) {
    return this.prismaService.clinicServiceQueue.findMany({
      where: {
        platformId,
        id: { in: ids },
      },
    });
  }
}
