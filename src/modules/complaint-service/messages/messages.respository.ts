import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '@n-database/prisma/prisma.service';
import { TransactionHost } from '@nestjs-cls/transactional';
import { TransactionalAdapterPrisma } from '@nestjs-cls/transactional-adapter-prisma';
import { FilterMessageParams } from './dto/filter-message.dto';

@Injectable()
export class MessagesRepository {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly txHost: TransactionHost<TransactionalAdapterPrisma>,
  ) { }

  async createMessage(
    data: Prisma.ComplaintServiceMessageUncheckedCreateInput,
    files: Prisma.ComplaintServiceMessageFileCreateManyMessageInput[],
  ) {
    return this.txHost.tx.complaintServiceMessage.create({
      data: {
        ...data,
        ...(files.length && {
          files: {
            createMany: {
              data: files,
            },
          },
        }),
      },
      select: {
        id: true,
        senderId: true,
        senderName: true,
        senderAvatarUrl: true,
        message: true,
        createdAt: true,
        title: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        files: {
          where: {
            isActive: true,
          },
          select: {
            url: true,
            type: true,
            metadata: true,
          },
        },
      },
    });
  }

  async findAll(platformId: number, filter: FilterMessageParams) {
    const { page, pageSize, complaintId } = filter;

    return this.prismaService.complaintServiceMessage.findMany({
      select: {
        id: true,
        senderId: true,
        senderName: true,
        senderAvatarUrl: true,
        message: true,
        createdAt: true,
        title: {
          select: {
            id: true,
            name: true,
            color: true,
          },
        },
        files: {
          where: {
            isActive: true,
          },
          select: {
            url: true,
            type: true,
            metadata: true,
          },
        },
      },
      where: {
        platformId,
        complaintId,
      },
      skip: (page - 1) * pageSize,
      take: pageSize,
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async count(platformId: number, filter: FilterMessageParams) {
    const { complaintId } = filter;
    return this.prismaService.complaintServiceMessage.count({
      where: {
        platformId,
        complaintId,
      },
    });
  }
}
