import { PrismaService } from '@n-database/prisma/prisma.service';
import { Injectable } from '@nestjs/common';
import { PrismaReplicaService } from '@n-database/prisma/prisma-replica.service';
import { CallType, Prisma } from '@prisma/client';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { FilterCallLogParams } from './dto/filter-call-log.dto';
import { FilterUserParams } from './dto/filter-user.dto';

@Injectable()
export class CallLogRepository {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly prismaReplicaService: PrismaReplicaService,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
  ) { }

  async findAll(platformId: number, filter: FilterCallLogParams) {
    const {
      page, pageSize, status, receiverIds, type, start, end, search, customerId,
    } = filter;

    return this.prismaService.callServiceCallLog.findMany({
      where: {
        platformId,
        ...(!!type && {
          type,
        }),
        ...(!!status && {
          status,
        }),
        ...(!!receiverIds && receiverIds.length > 0 && {
          callerId: { in: receiverIds },
        }),
        ...(!!start && !!end && {
          createdAt: { gte: start, lte: end },
        }),
        ...(!!customerId && type === CallType.OUTGOING && {
          receiverId: customerId,
        }),
        ...(!!customerId && type === CallType.INCOMING && {
          callerId: customerId,
        }),
        ...(!!customerId && !type && {
          OR: [
            { receiverId: customerId },
            { callerId: customerId },
          ],
        }),
        ...(!!search && type === CallType.OUTGOING && {
          OR: [
            { receiverName: { contains: search, mode: 'insensitive' } },
            { receiverPhone: { contains: search, mode: 'insensitive' } },
            ...(!Number.isNaN(Number(search)) ? [{ receiverId: { equals: Number(search) } }] : []),
          ],
        }),
        ...(!!search && type === CallType.INCOMING && {
          OR: [
            { callerName: { contains: search, mode: 'insensitive' } },
            { callerPhone: { contains: search, mode: 'insensitive' } },
            ...(!Number.isNaN(Number(search)) ? [{ callerId: { equals: Number(search) } }] : []),
          ],
        }),
      },
      include: {
        result: true,
      },
      take: pageSize,
      skip: (page - 1) * pageSize,
      orderBy: { id: 'desc' },
    });
  }

  async findUser(platformId: number, filter: FilterUserParams) {
    const {
      page, pageSize, search, type,
    } = filter;

    const where: Prisma.CallServiceCallLogWhereInput = {
      platformId,
    };

    const select: Prisma.CallServiceCallLogSelect = {};

    if (type === 'caller') {
      where.callerName = {
        contains: search,
        mode: 'insensitive',
      };
      select.callerId = true;
      select.callerName = true;
      select.callerPhone = true;
    } else {
      where.receiverName = {
        contains: search,
        mode: 'insensitive',
      };
      select.receiverId = true;
      select.receiverName = true;
      select.receiverPhone = true;
    }

    return this.prismaService.callServiceCallLog.findMany({
      where,
      select,
      take: pageSize,
      skip: (page - 1) * pageSize,
      orderBy: { createdAt: 'desc' },
    });
  }

  async countUser(platformId: number, filter: FilterUserParams) {
    const { search, type } = filter;

    const where: Prisma.CallServiceCallLogWhereInput = {
      platformId,
    };

    if (type === 'caller') {
      where.callerName = {
        contains: search,
        mode: 'insensitive',
      };
    } else {
      where.receiverName = {
        contains: search,
        mode: 'insensitive',
      };
    }

    return this.prismaService.callServiceCallLog.count({
      where,
    });
  }

  async count(platformId: number, filter: FilterCallLogParams) {
    const {
      status, receiverIds, type, search, start, end, customerId,
    } = filter;
    return this.prismaService.callServiceCallLog.count({
      where: {
        platformId,
        ...(!!type && {
          type,
        }),
        ...(!!status && {
          status,
        }),
        ...(!!receiverIds && receiverIds.length > 0 && {
          receiverId: { in: receiverIds },
        }),
        ...(!!start && !!end && {
          createdAt: { gte: start, lte: end },
        }),
        ...(!!customerId && type === CallType.OUTGOING && {
          receiverId: customerId,
        }),
        ...(!!customerId && type === CallType.INCOMING && {
          callerId: customerId,
        }),
        ...(!!customerId && !type && {
          OR: [
            { receiverId: customerId },
            { callerId: customerId },
          ],
        }),
        ...(!!search && type === CallType.OUTGOING && {
          OR: [
            { receiverName: { contains: search, mode: 'insensitive' } },
            { receiverPhone: { contains: search, mode: 'insensitive' } },
            ...(!Number.isNaN(Number(search)) ? [{ receiverId: { equals: Number(search) } }] : []),
          ],
        }),
        ...(!!search && type === CallType.INCOMING && {
          OR: [
            { callerName: { contains: search, mode: 'insensitive' } },
            { callerPhone: { contains: search, mode: 'insensitive' } },
            ...(!Number.isNaN(Number(search)) ? [{ callerId: { equals: Number(search) } }] : []),
          ],
        }),
      },
    });
  }

  async create(data: Prisma.CallServiceCallLogUncheckedCreateInput) {
    return this.prismaService.callServiceCallLog.create({
      data,
      include: {
        task: !!data.taskId,
      },
    });
  }

  async update(platformId: number, id: number, data: Prisma.CallServiceCallLogUncheckedUpdateInput) {
    return this.txHost.tx.callServiceCallLog.update({
      where: { platformId, id },
      data,
    });
  }

  async export(platformId: number, filter: FilterCallLogParams, limit: number, offset: number) {
    const {
      status, receiverIds, type, start, end,
    } = filter;
    return this.prismaReplicaService.callServiceCallLog.findMany({
      where: {
        platformId,
        ...(!!type && {
          type,
        }),
        ...(!!status && {
          status,
        }),
        ...(!!receiverIds && receiverIds.length > 0 && {
          receiverId: { in: receiverIds },
        }),
        ...(!!start && !!end && {
          createdAt: { gte: start, lte: end },
        }),
      },
      include: {
        task: true,
        result: true,
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset,
    });
  }

  async findMany(args: Prisma.CallServiceCallLogFindManyArgs) {
    return this.prismaService.callServiceCallLog.findMany(args);
  }

  async findOne(platformId: number, id: number) {
    return this.prismaService.callServiceCallLog.findUnique({
      where: { platformId, id },
    });
  }
}
